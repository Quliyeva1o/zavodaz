import { NextResponse, type NextRequest } from "next/server";
import { after } from "next/server";
import { and, eq, gt, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { applications, factories, vacancies } from "@/db/schema";
import { getNotificationPrefs } from "@/features/cabinet/notifications";
import { parseApplicationForm } from "@/features/vacancies/application";
import { spamCheck } from "@/features/contact/spam";
import { recordApplicationStat } from "@/features/stats/buffer";
import { saveCv } from "@/features/media/store";
import { deleteUnreferencedMedia } from "@/features/media/sweep";
import { BodyTooLargeError, isSameOrigin, readCapped, uploadBodyLimit } from "@/features/media/upload-body";
import { clientIpHash } from "@/lib/client-ip";
import { siteUrl, uploadDir } from "@/lib/env";
import { sendMail } from "@/lib/mail";
import { consumeAttempt } from "@/lib/rate-limit";
import { vacancyApplicationsHref } from "@/i18n/routes";

const LIMIT = 5; // applications per IP per hour (contact form's own limit, docs/12 Arxitektura)
const WINDOW_SEC = 60 * 60;

/**
 * POST /api/vakansiya/muraciet — public (no session), the open vacancy page's "Müraciət et" form
 * (step 8, spec §9.3). A single multipart request: ad/soyad/email/telefon + a PDF CV. The CV is never
 * emailed as an attachment (docs/12 R1) — only a link into the factory's own kabinet, if its notification
 * preference is on. 201 { ok: true } | 400/403/404/410/413/415/422/429 { error } or { errors }.
 */
export async function POST(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!isSameOrigin(request.headers.get("origin"), host, new URL(siteUrl).origin)) return json({ error: "origin" }, 403);

  // Rate limit BEFORE the (up to 200 MB) body is read: isSameOrigin alone is not enough to gate the
  // expensive read, since any client can set a matching Origin header. Headers only, no body/DB cost yet.
  const ipHash = await clientIpHash();
  if (!(await consumeAttempt(`vacancy-apply:${ipHash}`, LIMIT, WINDOW_SEC))) return json({ error: "rateLimited" }, 429);

  const limit = uploadBodyLimit("cv");
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) return json({ error: "size" }, 413);
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) return json({ error: "type" }, 415);

  let body: Uint8Array;
  try {
    body = await readCapped(request.body, limit);
  } catch (e) {
    if (e instanceof BodyTooLargeError) return json({ error: "size" }, 413);
    throw e;
  }

  let form: FormData;
  try {
    form = await new Response(body as BodyInit, { headers: { "content-type": contentType } }).formData();
  } catch {
    return json({ error: "decode" }, 400);
  }

  // Spam traps first, same as the contact form: a caught bot gets a fake success, never told it was caught.
  const spam = spamCheck(form);
  if (spam === "bot") return json({ ok: true }, 201);
  if (spam === "notReady") return json({ error: "notReady" }, 400);

  const vacancyId = String(form.get("vacancyId") ?? "");
  const [vacancy] = await db
    .select({ id: vacancies.id, factoryId: vacancies.factoryId })
    .from(vacancies)
    .where(and(eq(vacancies.id, vacancyId), eq(vacancies.status, "published"), or(isNull(vacancies.expiresAt), gt(vacancies.expiresAt, new Date()))));
  if (!vacancy) return json({ error: "vacancy" }, 404);

  const parsed = parseApplicationForm(form);
  if (!parsed.ok) return json({ errors: parsed.errors }, 422);

  const files = form.getAll("cv");
  if (files.length !== 1 || !(files[0] instanceof File)) return json({ error: "type" }, 415);

  const [factory] = await db.select({ userId: factories.userId, email: factories.email }).from(factories).where(eq(factories.id, vacancy.factoryId));
  const saved = await saveCv(files[0], factory?.userId ?? null);
  if ("error" in saved) return json(saved, saved.error === "size" ? 413 : saved.error === "type" ? 415 : 422);

  const d = parsed.data;
  try {
    await db.insert(applications).values({ vacancyId: vacancy.id, firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone, cvMediaId: saved.id });
  } catch {
    // The vacancy can be deleted by its owner while a large CV upload is still in flight (saveCv above);
    // the insert's FK then fails. Reclaim the now-orphaned CV immediately rather than waiting for the 24h sweep.
    await deleteUnreferencedMedia(db, uploadDir, saved.id);
    return json({ error: "vacancy" }, 404);
  }
  after(() => recordApplicationStat(vacancy.factoryId));

  if (factory?.userId && factory.email) {
    after(async () => {
      const prefs = await getNotificationPrefs(factory.userId!);
      if (!prefs.vacancyApplications) return;
      await sendMail({
        to: [factory.email],
        subject: "Zavod.az — yeni vakansiya müraciəti",
        text: [
          `Ad: ${d.firstName} ${d.lastName}`,
          `E-mail: ${d.email}`,
          `Telefon: ${d.phone}`,
          "",
          `Kabinetdə baxın: ${siteUrl}${vacancyApplicationsHref("az", vacancy.id)}`,
        ].join("\n"),
      });
    });
  }

  return json({ ok: true }, 201);
}

const json = (data: unknown, status: number) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

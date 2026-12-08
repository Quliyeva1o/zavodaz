import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { applications } from "@/db/schema";
import { getOwnedApplicationCv } from "@/features/cabinet/applications";
import { getMyFactoryId } from "@/features/cabinet/queries";
import { getSessionUser } from "@/lib/auth";
import { CV_FILE } from "@/features/media/url";
import { uploadDir } from "@/lib/env";

/**
 * GET /api/kabinet/applications/<id>/cv — the "Yüklə" column of the vacancy-applications table (step 8).
 * CVs are `is_private` media, never reachable via the public `/media/[...path]` route: only the factory
 * that owns the vacancy, or an admin, may download one (docs/12 R7).
 */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getSessionUser();
  if (!user) return new Response("Not found", { status: 404 });

  let cvMediaId: string | null = null;
  if (user.role === "admin") {
    const [row] = await db
      .select({ cvMediaId: applications.cvMediaId })
      .from(applications)
      .where(and(eq(applications.id, id), isNull(applications.deletedAt)));
    cvMediaId = row?.cvMediaId ?? null;
  } else if (user.role === "factory") {
    const factoryId = await getMyFactoryId(user.id);
    cvMediaId = factoryId ? (await getOwnedApplicationCv(factoryId, id))?.cvMediaId ?? null : null;
  }
  if (!cvMediaId) return new Response("Not found", { status: 404 });

  try {
    const data = await readFile(path.join(uploadDir, cvMediaId, CV_FILE));
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=cv.pdf",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}

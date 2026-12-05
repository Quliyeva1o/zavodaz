// Self-service profile form (step 7, Figma "Profilin qurulması" + "Tənzimləmələr/Şəxsi kabinet"): a
// stricter sibling of the admin schema (features/factories/admin.ts) — almost every field is required
// here (Figma marks them "*"), which the admin form deliberately does not enforce (a draft can be bare).
// Pure (zod only): shared by the server actions and the unit tests.
import { z } from "zod";
import { COOPERATION, FACTORY_TYPES, type FactoryType } from "@/features/catalog/types";
import { multiline, optionalText, webUrl, youtubeVideoId, youtubeWatchUrl } from "@/features/factory/content-admin";
import { SOCIALS, type SocialKey } from "@/features/settings/links";
import { isReservedSlug, CUSTOM_SLUG_RE } from "./custom-slug";

const required = (schema: z.ZodType<string>, message = "Məcburidir") => schema.pipe(z.string().min(1, message));

const requiredId = z.preprocess(
  (v) => (typeof v === "string" ? Number(v.trim()) : v),
  z.number({ error: "Seçin" }).int("Seçin").positive("Seçin"),
);

const requiredNumber = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" ? Number(v.trim()) : v),
    z.number({ error: "Yanlış say" }).int("Yanlış say").min(1, "Yanlış say").max(max, "Yanlış say"),
  );

const requiredUrl = (message: string, protocols: string[]) => required(webUrl(message, protocols), message);

const emptySocials = () => Object.fromEntries(SOCIALS.map((k) => [k, ""])) as Record<SocialKey, string>;

/** Figma anket "İstehsalat Modeli *" is a single select, unlike the admin's (and the catalog filter's) multi-select. */
const singleProductionModel = z.preprocess(
  (v) => (typeof v === "string" ? Number(v.trim()) : v),
  z.number({ error: "Seçin" }).int("Seçin").positive("Seçin"),
);

export const profileFormSchema = z.object({
  type: z.enum(FACTORY_TYPES, { error: "Tipi seçin" }),
  name: required(z.string().trim().max(120, "Ən çox 120 simvol"), "Ad məcburidir"),
  about: required(multiline(400), "Zavod haqqında məlumat məcburidir"),
  equipmentText: required(multiline(400), "Avadanlıqların siyahısı məcburidir"),
  industryId: requiredId,
  productTypeId: requiredId,
  productionModelIds: z.array(singleProductionModel).length(1, "Birini seçin").transform((ids) => ids),
  cooperation: z
    .array(z.enum(COOPERATION, { error: "Naməlum əməkdaşlıq növü" }))
    .default([])
    .transform((list) => COOPERATION.filter((c) => list.includes(c))),
  employeeCount: requiredNumber(1_000_000),
  capacityText: required(optionalText(200), "Gündəlik/aylıq istehsal gücü məcburidir"),
  cityId: requiredId,
  address: required(optionalText(200), "Ünvan məcburidir"),
  email: required(z.string().trim().max(120, "Ən çox 120 simvol"), "E-poçt məcburidir").refine((s) => z.email().safeParse(s).success, "E-poçt formatı yanlışdır"),
  phone: required(optionalText(40), "Telefon məcburidir").refine((s) => /^[0-9+()\-.\s]+$/.test(s), "Telefon formatı yanlışdır"),
  website: requiredUrl("http:// və ya https:// ilə başlayan sayt ünvanı yazın", ["https:", "http:"]),
  youtubeUrl: z
    .string()
    .trim()
    .min(1, "Video linki məcburidir")
    .transform((s, ctx) => {
      const id = youtubeVideoId(s);
      if (!id) {
        ctx.addIssue({ code: "custom", message: "Yalnız youtube.com və ya youtu.be linki" });
        return z.NEVER;
      }
      return youtubeWatchUrl(id);
    }),
  socials: z
    .object(Object.fromEntries(SOCIALS.map((k) => [k, webUrl("https:// ilə başlayan link yazın", ["https:"])])) as Record<SocialKey, ReturnType<typeof webUrl>>)
    .default(emptySocials)
    .transform((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== "")) as Partial<Record<SocialKey, string>>),
  legalName: optionalText(160),
});

export type ProfileInput = z.output<typeof profileFormSchema>;

export type ProfileRaw = {
  type: string;
  name: string;
  about: string;
  equipmentText: string;
  industryId: string;
  productTypeId: string;
  productionModelIds: string[];
  cooperation: string[];
  employeeCount: string;
  capacityText: string;
  cityId: string;
  address: string;
  email: string;
  phone: string;
  website: string;
  youtubeUrl: string;
  socials: Record<SocialKey, string>;
  legalName: string;
};

export const EMPTY_PROFILE: ProfileRaw = {
  type: "zavod",
  name: "",
  about: "",
  equipmentText: "",
  industryId: "",
  productTypeId: "",
  productionModelIds: [],
  cooperation: [],
  employeeCount: "",
  capacityText: "",
  cityId: "",
  address: "",
  email: "",
  phone: "",
  website: "",
  youtubeUrl: "",
  socials: emptySocials(),
  legalName: "",
};

export function profileRawFromForm(form: FormData): ProfileRaw {
  const str = (key: string) => {
    const v = form.get(key);
    return typeof v === "string" ? v : "";
  };
  return {
    type: str("type"),
    name: str("name"),
    about: str("about"),
    equipmentText: str("equipmentText"),
    industryId: str("industryId"),
    productTypeId: str("productTypeId"),
    productionModelIds: form.get("productionModelIds") !== null ? [str("productionModelIds")] : [],
    cooperation: form.getAll("cooperation").filter((v): v is string => typeof v === "string"),
    employeeCount: str("employeeCount"),
    capacityText: str("capacityText"),
    cityId: str("cityId"),
    address: str("address"),
    email: str("email"),
    phone: str("phone"),
    website: str("website"),
    youtubeUrl: str("youtubeUrl"),
    socials: Object.fromEntries(SOCIALS.map((k) => [k, str(`socials.${k}`)])) as Record<SocialKey, string>,
    legalName: str("legalName"),
  };
}

type ProfileRow = {
  type: FactoryType;
  name: string;
  about: string;
  equipmentText: string;
  industryId: number | null;
  productTypeId: number | null;
  productionModelIds: number[];
  cooperation: string[];
  employeeCount: number | null;
  capacityText: string;
  cityId: number | null;
  address: string;
  email: string;
  phone: string;
  website: string;
  youtubeUrl: string;
  socials: Partial<Record<SocialKey, string>>;
  legalName: string;
};

export const profileToRaw = (f: ProfileRow): ProfileRaw => ({
  type: f.type,
  name: f.name,
  about: f.about,
  equipmentText: f.equipmentText,
  industryId: f.industryId === null ? "" : String(f.industryId),
  productTypeId: f.productTypeId === null ? "" : String(f.productTypeId),
  productionModelIds: f.productionModelIds.slice(0, 1).map(String),
  cooperation: f.cooperation,
  employeeCount: f.employeeCount === null ? "" : String(f.employeeCount),
  capacityText: f.capacityText,
  cityId: f.cityId === null ? "" : String(f.cityId),
  address: f.address,
  email: f.email,
  phone: f.phone,
  website: f.website,
  youtubeUrl: f.youtubeUrl,
  socials: { ...emptySocials(), ...f.socials },
  legalName: f.legalName,
});

export function parseProfile(raw: ProfileRaw): { ok: true; data: ProfileInput } | { ok: false; errors: Record<string, string> } {
  const r = profileFormSchema.safeParse(raw);
  if (r.success) return { ok: true, data: r.data };
  const errors: Record<string, string> = {};
  for (const i of r.error.issues) {
    // Same convention as admin's parseFactory: a nested socials.<key> issue keys as "social_<key>" (ProfileForm looks it up that way, one field per network).
    const key = i.path[0] === "socials" && typeof i.path[1] === "string" ? "social_" + i.path[1] : String(i.path[0] ?? "form");
    errors[key] ??= i.message;
  }
  return { ok: false, errors };
}

export { CUSTOM_SLUG_RE, isReservedSlug };
export { parseCustomSlug } from "./custom-slug";

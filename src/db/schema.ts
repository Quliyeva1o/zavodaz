import { sql } from "drizzle-orm";
import { bigint, boolean, check, customType, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, real, serial, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { Localized } from "@/i18n/config";
import type { RichDoc } from "@/features/pages/types";
import type { SocialKey } from "@/features/settings/links";

/** Generated full-text column (drizzle/0007 az_norm + 0008); never written by the app. */
const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
};

// ---------- Users & sessions (admins now, factory accounts in step 6) ----------

export const userRole = pgEnum("user_role", ["admin", "factory"]);
export const userStatus = pgEnum("user_status", ["active", "blocked"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  role: userRole("role").notNull(),
  /** Admins sign in with email; factories with a username (Figma "İstifadəçi adı"). Factories still
   * get an email on file (step 6, from the registration form) — it is only used to look a user up
   * for password reset, never to sign in. */
  email: text("email").unique(),
  username: text("username").unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  status: userStatus("status").notNull().default("active"),
  ...timestamps,
});

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 of the cookie token — the raw token is never stored. */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Password-reset codes (spec §9.1 bənd 4): 4 digits, 10 min, max 5 attempts. The raw code is never stored. */
export const authCodes = pgTable(
  "auth_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose").$type<"reset">().notNull().default("reset"),
    /** SHA-256 of the 4-digit code — same hashing as sessions.id. */
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    attempts: smallint("attempts").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("auth_codes_user_idx").on(t.userId)],
);

// ---------- Infrastructure ----------

/** Last invalidation time per cache tag, shared by all app processes (lib/cache). */
export const cacheTags = pgTable("cache_tags", {
  tag: text("tag").primaryKey(),
  expiredAt: bigint("expired_at", { mode: "number" }).notNull(),
});

/** Admin-edited site-wide settings (header/footer contacts, socials), one JSON row per key. */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

/** Fixed-window counters for login and form limits (lib/rate-limit). */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull(),
});

// ---------- Static pages (title, short intro, rich body, SEO) ----------
export const pages = pgTable("pages", {
  key: text("key").primaryKey(), // terms | privacy | help | tariffs | contact
  title: jsonb("title").$type<Localized>().notNull(),
  intro: jsonb("intro").$type<Localized>().notNull(),
  body: jsonb("body").$type<Localized<RichDoc | null>>().notNull(),
  seo: jsonb("seo").$type<{ title: Localized; description: Localized }>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const faqItems = pgTable("faq_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  question: jsonb("question").$type<Localized>().notNull(),
  answer: jsonb("answer").$type<Localized>().notNull(),
  sort: integer("sort").notNull().default(0),
  published: boolean("published").notNull().default(true),
  ...timestamps,
});

export const tariffPlans = pgTable("tariff_plans", {
  code: text("code").primaryKey(), // standart | premium | vip
  icon: text("icon").notNull(), // asterisk | diamonds-four | crown-simple
  name: jsonb("name").$type<Localized>().notNull(),
  /** Prices in qəpik (1 ₼ = 100). 0 = free. */
  priceMonthQ: integer("price_month_q").notNull(),
  priceYearQ: integer("price_year_q"),
  features: jsonb("features").$type<Localized<string[]>>().notNull(),
  /** null = unlimited; enforced in step 9. */
  limits: jsonb("limits").$type<{ products: number | null; vacancies: number | null }>().notNull(),
  sort: integer("sort").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    topicId: text("topic_id").notNull(),
    /** Topic label (AZ) at the time of sending — topics can be renamed later. */
    topicLabel: text("topic_label").notNull(),
    message: text("message").notNull(),
    lang: text("lang").notNull(),
    ipHash: text("ip_hash").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("contact_messages_created_idx").on(t.createdAt)],
);

// ---------- Catalog: filter dictionaries, media, factories (step 2) ----------

export const factoryType = pgEnum("factory_type", ["zavod", "fabrik", "sex", "emalatxana", "kombinat", "aqropark"]);
export const factoryStatus = pgEnum("factory_status", ["draft", "published", "hidden"]);

export const registrationRequestStatus = pgEnum("registration_request_status", ["new", "approved", "rejected"]);

/**
 * One row per "Qeydiyyat üçün müraciət" submission (spec §4, step 6). The account is created
 * immediately on submit (no admin approval gate — user decision 2026-12-03): status is always
 * written as "approved" with user_id set in the same transaction. "new"/"rejected" are kept in the
 * enum for a future admin-approval gate (or a SİMA-verified flow) without a schema change; nothing
 * sets them yet.
 */
export const registrationRequests = pgTable("registration_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  factoryType: factoryType("factory_type").notNull(),
  factoryName: text("factory_name").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  status: registrationRequestStatus("status").notNull().default("approved"),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

const dictColumns = () => ({
  id: serial("id").primaryKey(),
  /** Same in every language (spec §5), unique per dictionary. */
  slug: text("slug").notNull().unique(),
  name: jsonb("name").$type<Localized>().notNull(),
  sort: integer("sort").notNull().default(0),
});
export const dictCities = pgTable("dict_cities", dictColumns());
export const dictIndustries = pgTable("dict_industries", dictColumns());
export const dictProductTypes = pgTable("dict_product_types", dictColumns());
export const dictProductionModels = pgTable("dict_production_models", dictColumns());

/**
 * Uploads (spec §6.5), files under UPLOAD_DIR/<id>/.
 * image: WebP variants + blur placeholder. pdf (catalogues): `<id>/file.pdf`; width/height 0, no variants, blur "".
 */
export const media = pgTable(
  "media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").$type<"image" | "pdf" | "cv">().notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    /** Widths that exist as `<id>/<w>.webp`, ascending. */
    variants: jsonb("variants").$type<number[]>().notNull(),
    blur: text("blur").notNull(), // data:image/webp;base64,…
    /** Bytes on disk (all variants of an image; the PDF file itself). */
    size: integer("size").notNull(),
    /** Step 8 (spec §4): who uploaded a CV (the applicant has no account) — only set for `kind: "cv"`. */
    ownerUserId: uuid("owner_user_id").references(() => users.id, { onDelete: "set null" }),
    /** Step 8: true for CVs — never served by the public `/media/[...path]` route, only the session-checked kabinet route. */
    isPrivate: boolean("is_private").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_owner_idx").on(t.ownerUserId).where(sql`${t.ownerUserId} is not null`)],
);

export const factories = pgTable(
  "factories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }), // step 6
    type: factoryType("type").notNull(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    /** Figma anket "Haqqında 0/400"; the card shows the first two lines. */
    about: text("about").notNull().default(""),
    industryId: integer("industry_id").references(() => dictIndustries.id, { onDelete: "set null" }),
    productTypeId: integer("product_type_id").references(() => dictProductTypes.id, { onDelete: "set null" }),
    cityId: integer("city_id").references(() => dictCities.id, { onDelete: "set null" }),
    productionModelIds: integer("production_model_ids").array().notNull().default(sql`'{}'::int[]`),
    cooperation: text("cooperation").array().notNull().default(sql`'{}'::text[]`),
    coverId: uuid("cover_id").references(() => media.id, { onDelete: "set null" }),
    // ---- Factory page (step 3). Single-language content (spec §4): everyone sees the same text. ----
    /** Figma "Agro Trade Supply MMC" under the name. */
    legalName: text("legal_name").notNull().default(""),
    logoId: uuid("logo_id").references(() => media.id, { onDelete: "set null" }),
    /** "Texniki imkanlar" tab; line breaks are kept. */
    equipmentText: text("equipment_text").notNull().default(""),
    employeeCount: integer("employee_count"),
    capacityText: text("capacity_text").notNull().default(""),
    phone: text("phone").notNull().default(""),
    email: text("email").notNull().default(""),
    website: text("website").notNull().default(""),
    address: text("address").notNull().default(""),
    youtubeUrl: text("youtube_url").notNull().default(""),
    /** Only the networks the factory filled in (the same six as the site footer). */
    socials: jsonb("socials").$type<Partial<Record<SocialKey, string>>>().notNull().default({}),
    verified: boolean("verified").notNull().default(false),
    status: factoryStatus("status").notNull().default("draft"),
    /** Step 7: has the factory saved the post-registration questionnaire once? Gates `/kabinet` until then. */
    profileSetupDone: boolean("profile_setup_done").notNull().default(false),
    /** Step 7, Figma "Fərdi URL": free text, no `slugify` — `zavod.az/<customSlug>` 301s to the canonical page. */
    customSlug: text("custom_slug"),
    tariffCode: text("tariff_code").notNull().default("standart"),
    tariffUntil: timestamp("tariff_until", { withTimezone: true }),
    /** 2 vip, 1 premium, 0 otherwise — set on save; step 9 cron resets expired ones. */
    tariffRank: smallint("tariff_rank").notNull().default(0),
    ratingAvg: real("rating_avg").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    /** Search (step 4): name A, legal name B, about C; letters folded with az_norm, 'simple' config (no stemming, any language). */
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('simple', az_norm(name)), 'A') || setweight(to_tsvector('simple', az_norm(legal_name)), 'B') || setweight(to_tsvector('simple', az_norm(about)), 'C')`,
    ),
    ...timestamps,
  },
  (t) => [
    index("factories_search_gin").using("gin", t.searchVector).where(sql`${t.status} = 'published'`),
    // Default order (user decision 2026-11-17): VIP → Premium → rest, verified first, newest first.
    index("factories_pub_default_idx")
      .on(t.tariffRank.desc().nullsFirst(), t.verified.desc().nullsFirst(), t.createdAt.desc().nullsFirst(), t.id.desc().nullsFirst())
      .where(sql`${t.status} = 'published'`),
    index("factories_pub_type_idx")
      .on(t.type, t.tariffRank.desc().nullsFirst(), t.verified.desc().nullsFirst(), t.createdAt.desc().nullsFirst(), t.id.desc().nullsFirst())
      .where(sql`${t.status} = 'published'`),
    // Must match ORDER BY exactly (catalog-sql.ts). Postgres: DESC means NULLS FIRST in ORDER BY, so DESC index columns
    // are declared NULLS FIRST (drizzle defaults to NULLS LAST, which the planner cannot use for ORDER BY ... DESC).
    index("factories_pub_rating_desc_idx")
      .on(t.ratingAvg.desc().nullsFirst(), t.ratingCount.desc().nullsFirst(), t.id.desc().nullsFirst())
      .where(sql`${t.status} = 'published'`),
    index("factories_pub_rating_asc_idx")
      .on(t.ratingAvg, t.ratingCount.desc().nullsFirst(), t.id.desc().nullsFirst())
      .where(sql`${t.status} = 'published'`),
    index("factories_city_idx").on(t.cityId),
    index("factories_industry_idx").on(t.industryId),
    index("factories_product_type_idx").on(t.productTypeId),
    index("factories_models_gin").using("gin", t.productionModelIds),
    index("factories_coop_gin").using("gin", t.cooperation),
    // The orphan sweep (features/media/sweep.ts) asks "is this media row still referenced?" with NOT EXISTS on both columns.
    index("factories_cover_idx").on(t.coverId).where(sql`${t.coverId} is not null`),
    index("factories_logo_idx").on(t.logoId).where(sql`${t.logoId} is not null`),
    // lower(...): isCustomSlugTaken (features/cabinet/queries.ts) checks case-insensitively — the index must match, or two
    // concurrent saves of case-variant slugs ("AgroTrade" / "agrotrade") could both pass that check and both insert.
    uniqueIndex("factories_custom_slug_idx").on(sql`lower(${t.customSlug})`).where(sql`${t.customSlug} is not null`),
  ],
);

// ---------- Factory page: gallery, certificates, PDF catalogues, products, vacancies, ratings (step 3) ----------
// Every media reference (the `media_id` columns here, plus factories.cover_id / logo_id above) must also be in the reference check of
// features/media/sweep.ts, and each needs an index on that column for the sweep's NOT EXISTS (factories: partial indexes on the non-null ids).

/** Products and vacancies: only `published` ones are public (and only while their factory is published). */
export const contentStatus = pgEnum("content_status", ["draft", "published", "hidden"]);

/** "Media" tab photos, at most 6 (checked by the admin action). */
export const factoryImages = pgTable(
  "factory_images",
  {
    factoryId: uuid("factory_id")
      .notNull()
      .references(() => factories.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => media.id),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.factoryId, t.mediaId] }), index("factory_images_media_idx").on(t.mediaId)],
);

export const factoryCertificates = pgTable(
  "factory_certificates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    factoryId: uuid("factory_id")
      .notNull()
      .references(() => factories.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => media.id),
    title: text("title").notNull().default(""),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("factory_certificates_factory_idx").on(t.factoryId, t.sort), index("factory_certificates_media_idx").on(t.mediaId)],
);

/** PDF catalogues ("Məhsullar" tab); `media.kind` = pdf. */
export const factoryFiles = pgTable(
  "factory_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    factoryId: uuid("factory_id")
      .notNull()
      .references(() => factories.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => media.id),
    title: text("title").notNull(),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("factory_files_factory_idx").on(t.factoryId, t.sort), index("factory_files_media_idx").on(t.mediaId)],
);

export const products = pgTable(
  "products",
  {
    /** Also the public 7-digit product code (`…/mehsullar/1519494-mehsulun-adi`): numbering starts at 1 000 000. */
    id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity({ startWith: 1_000_000 }),
    factoryId: uuid("factory_id")
      .notNull()
      .references(() => factories.id, { onDelete: "cascade" }),
    /** Cosmetic part of the URL; a wrong one redirects to the right one (the code is the key). */
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    /** Figma "Təsvir 0/400" (checked by the admin action). */
    description: text("description").notNull().default(""),
    status: contentStatus("status").notNull().default("draft"),
    /** Step 9: true when the tariff cron hid this row for exceeding the new (lower) limit — distinguishes it
     * from one the owner hid on purpose, so a renewed tariff restores only the ones it hid itself. */
    hiddenByLimit: boolean("hidden_by_limit").notNull().default(false),
    /** Search (step 4): name A, description C. */
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('simple', az_norm(name)), 'A') || setweight(to_tsvector('simple', az_norm(description)), 'C')`,
    ),
    ...timestamps,
  },
  (t) => [
    index("products_search_gin").using("gin", t.searchVector).where(sql`${t.status} = 'published'`),
    // Factory "Məhsullar" tab and "Oxşar məhsullar": newest first. DESC columns NULLS FIRST to match ORDER BY … DESC.
    index("products_factory_list_idx").on(t.factoryId, t.status, t.createdAt.desc().nullsFirst(), t.id.desc().nullsFirst()),
  ],
);

/** At most 6 per product (checked by the admin action); the lowest `sort` is the main image. */
export const productImages = pgTable(
  "product_images",
  {
    productId: bigint("product_id", { mode: "number" })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => media.id),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.productId, t.mediaId] }), index("product_images_media_idx").on(t.mediaId)],
);

/** Spec §4. The factory tab lists them now; CRUD and the public vacancy page arrive in step 8. */
export const vacancies = pgTable(
  "vacancies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    factoryId: uuid("factory_id")
      .notNull()
      .references(() => factories.id, { onDelete: "cascade" }),
    /** `/vakansiyalar/<slug>`. */
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    cityId: integer("city_id").references(() => dictCities.id, { onDelete: "set null" }),
    /** Monthly amount in whole currency units; null = not stated. */
    salary: integer("salary"),
    currency: text("currency").notNull().default("AZN"),
    employmentType: text("employment_type").notNull().default(""),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    /** Figma "Haqqında 0/700". */
    description: text("description").notNull().default(""),
    status: contentStatus("status").notNull().default("draft"),
    /** Step 9: true when the tariff cron hid this row for exceeding the new (lower) limit — distinguishes it
     * from one the owner hid on purpose, so a renewed tariff restores only the ones it hid itself. */
    hiddenByLimit: boolean("hidden_by_limit").notNull().default(false),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("vacancies_slug_idx").on(t.slug),
    index("vacancies_factory_list_idx").on(t.factoryId, t.status, t.publishedAt.desc().nullsFirst(), t.id.desc().nullsFirst()),
  ],
);

/**
 * CV applications on the public vacancy page (step 8, spec §4). `cvMediaId` is a private `media` row
 * (owner = the factory's user, never the applicant, who has no account) — only the owning factory and
 * admin may download it (features/cabinet/applications.ts, src/app/api/kabinet/applications/[id]/cv).
 * "seçib sil" is a soft delete (`deletedAt`): list queries always filter it out.
 */
export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    vacancyId: uuid("vacancy_id")
      .notNull()
      .references(() => vacancies.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    cvMediaId: uuid("cv_media_id")
      .notNull()
      .references(() => media.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("applications_vacancy_idx").on(t.vacancyId, t.createdAt.desc().nullsFirst(), t.id.desc().nullsFirst()),
    index("applications_cv_idx").on(t.cvMediaId),
  ],
);

/**
 * Product inquiries (dizayner əlavəsi 2026-11-26, spec §9.3): the public product-page "Müraciət et" form,
 * only reachable while the factory's tariff is paid. `factoryId` is denormalized from `productId` so the
 * kabinet "Müraciətlər" list never joins through `products` — never sent an email (R3 of docs/12, the
 * notification IS the kabinet list, like tap.az). No CV field (the form has none, unlike `applications`).
 */
export const productInquiries = pgTable(
  "product_inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: bigint("product_id", { mode: "number" })
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    factoryId: uuid("factory_id")
      .notNull()
      .references(() => factories.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    index("product_inquiries_factory_idx").on(t.factoryId, t.createdAt.desc().nullsFirst(), t.id.desc().nullsFirst()),
    index("product_inquiries_product_idx").on(t.productId),
  ],
);

/** One vote per voter and factory, which the voter may change (upsert). `voter_hash` = sha256(cookie id + ip hash). */
export const ratings = pgTable(
  "ratings",
  {
    factoryId: uuid("factory_id")
      .notNull()
      .references(() => factories.id, { onDelete: "cascade" }),
    voterHash: text("voter_hash").notNull(),
    /** Hashed client IP (IPv6 as /64) at the first vote; null on votes from before the per-IP cap. Counts distinct voters per IP. */
    ipHash: text("ip_hash"),
    score: smallint("score").notNull(),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.factoryId, t.voterHash] }),
    index("ratings_factory_ip_idx").on(t.factoryId, t.ipHash),
    check("ratings_score_check", sql`${t.score} between 1 and 5`),
  ],
);

// ---------- News and banners (step 5) ----------

/** Admin content, `{az,en,ru}` (spec §8): per-language slug (own URL segment per language), unlike factories/products. */
export const news = pgTable(
  "news",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: jsonb("slug").$type<Localized>().notNull(),
    title: jsonb("title").$type<Localized>().notNull(),
    excerpt: jsonb("excerpt").$type<Localized>().notNull(),
    body: jsonb("body").$type<Localized>().notNull(),
    // Required (plan R1); no onDelete action — sweep.ts never deletes a referenced media row, so this never fires.
    coverId: uuid("cover_id")
      .notNull()
      .references(() => media.id),
    /** YouTube link shown after the body and gallery; empty = none. */
    videoUrl: text("video_url").notNull().default(""),
    /** VIP/Premium "reportaj" (spec §4.10), optional. */
    factoryId: uuid("factory_id").references(() => factories.id, { onDelete: "set null" }),
    /** null = qaralama (draft); future = scheduled; past/now = live (spec has no separate status column). */
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** Search (step 5): title A, excerpt B — same az_norm/'simple' approach as factories/products (step 4). */
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      sql`setweight(to_tsvector('simple', az_norm(coalesce(title->>'az','') || ' ' || coalesce(title->>'en','') || ' ' || coalesce(title->>'ru',''))), 'A')
        || setweight(to_tsvector('simple', az_norm(coalesce(excerpt->>'az','') || ' ' || coalesce(excerpt->>'en','') || ' ' || coalesce(excerpt->>'ru',''))), 'B')`,
    ),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("news_slug_az_idx").on(sql`(${t.slug}->>'az')`),
    uniqueIndex("news_slug_en_idx").on(sql`(${t.slug}->>'en')`),
    uniqueIndex("news_slug_ru_idx").on(sql`(${t.slug}->>'ru')`),
    index("news_search_gin").using("gin", t.searchVector).where(sql`${t.publishedAt} is not null`),
    // Public list + "oxşar xəbərlər": newest first, published only. DESC columns NULLS FIRST (ORDER BY … DESC).
    index("news_published_idx").on(t.publishedAt.desc().nullsFirst(), t.id.desc().nullsFirst()).where(sql`${t.publishedAt} is not null`),
    index("news_cover_idx").on(t.coverId),
    index("news_factory_idx").on(t.factoryId).where(sql`${t.factoryId} is not null`),
  ],
);

/** Extra gallery images in the article body (admin, 0–3 — a controller simplification of the planned 0–6, sort naxışı factory_images-lə eyni). */
export const newsImages = pgTable(
  "news_images",
  {
    newsId: uuid("news_id")
      .notNull()
      .references(() => news.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => media.id),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.newsId, t.mediaId] }), index("news_images_media_idx").on(t.mediaId)],
);

/** Reklam yerləri (spec §4): slot = `footer | home-1 | home-2 | home-3 | factory-sidebar | news-sidebar` (plan docs/09). */
export const banners = pgTable(
  "banners",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slot: text("slot").notNull(),
    imageId: jsonb("image_id").$type<Localized>().notNull(),
    url: text("url").notNull().default(""),
    activeFrom: timestamp("active_from", { withTimezone: true }),
    activeTo: timestamp("active_to", { withTimezone: true }),
    sort: integer("sort").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Active-banner-per-slot lookup (features/banners/queries.ts): slot match, sort ASC, filtered further in SQL by date range.
    index("banners_slot_idx").on(t.slot, t.sort),
  ],
);

/**
 * Old public paths → current ones (301), written when a factory or dictionary slug changes (features/factory/slug-redirect.ts).
 * Chains are kept one hop long: every `to_path` is a live path, never another `from_path`.
 */
export const redirects = pgTable(
  "redirects",
  {
    fromPath: text("from_path").primaryKey(),
    toPath: text("to_path").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("redirects_to_idx").on(t.toPath)],
);

/** Email notification opt-outs (step 7, Figma "Xəbər bülleteni"). Missing row = every key defaults to on. */
export const notificationPrefs = pgTable("notification_prefs", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  keys: jsonb("keys").$type<Partial<Record<string, boolean>>>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

// ---------- Tariffs, payments, statistics (step 9) ----------

export const paymentStatus = pgEnum("payment_status", ["approved", "cancelled"]);
export const paymentPeriod = pgEnum("payment_period", ["month", "year"]);

/**
 * One row per "Tarifə qoşul" (spec §9.5, docs/13 R2/R2.1). v1 has no real payment gateway: the factory
 * reports its own bank transfer and the tariff activates at once ("Ödənişi göndərdim") — there is no
 * pending/admin-approval state. `status` only ever moves `approved` → `cancelled`, and only an admin who
 * finds no matching bank transfer does that (R2.1), which reverts the factory to the standard tariff.
 * `startsAt`/`endsAt` are the activated period, always known at insert time (unlike a real gateway, where
 * they would wait for the provider's callback) — a future real-provider adapter fills them the same way,
 * just from `handleCallback()` instead of immediately.
 */
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    factoryId: uuid("factory_id")
      .notNull()
      .references(() => factories.id, { onDelete: "cascade" }),
    planCode: text("plan_code")
      .notNull()
      .references(() => tariffPlans.code),
    period: paymentPeriod("period").notNull(),
    /** Qəpik, the plan's price for `period` at the time of payment (plan prices can change later). */
    amountQ: integer("amount_q").notNull(),
    status: paymentStatus("status").notNull().default("approved"),
    /** "bank_transfer" in v1; a real provider's own name (e.g. a future Birbank adapter) later. */
    method: text("method").notNull().default("bank_transfer"),
    /** Shown to the factory as the bank transfer's "Təyinat" reference — never a card/IBAN number. */
    reference: text("reference").notNull(),
    /** Admin's note when cancelling (R2.1) — why no matching transfer was found. */
    note: text("note"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedBy: uuid("decided_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [
    index("payments_factory_idx").on(t.factoryId, t.createdAt.desc().nullsFirst(), t.id.desc().nullsFirst()),
    index("payments_status_idx").on(t.status, t.createdAt.desc().nullsFirst()),
    uniqueIndex("payments_reference_idx").on(t.reference),
  ],
);

/**
 * Daily per-factory counters (spec §6.4/§9.6): never written on page render — the client beacons to
 * `/api/stats`, a module-level buffer collects hits, and a 30-second interval flushes a batched UPSERT
 * here. Kept by day so a future per-period filter (docs/13 R5) needs no schema change; the kabinet
 * Statistika page currently only reads the all-time sum.
 */
export const statsDaily = pgTable(
  "stats_daily",
  {
    factoryId: uuid("factory_id")
      .notNull()
      .references(() => factories.id, { onDelete: "cascade" }),
    day: date("day", { mode: "string" }).notNull(),
    views: integer("views").notNull().default(0),
    websiteClicks: integer("website_clicks").notNull().default(0),
    applications: integer("applications").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.factoryId, t.day] })],
);

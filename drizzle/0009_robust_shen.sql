CREATE TABLE "banners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slot" text NOT NULL,
	"image_id" jsonb NOT NULL,
	"url" text DEFAULT '' NOT NULL,
	"active_from" timestamp with time zone,
	"active_to" timestamp with time zone,
	"sort" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "news" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" jsonb NOT NULL,
	"title" jsonb NOT NULL,
	"excerpt" jsonb NOT NULL,
	"body" jsonb NOT NULL,
	"cover_id" uuid NOT NULL,
	"video_url" text DEFAULT '' NOT NULL,
	"factory_id" uuid,
	"published_at" timestamp with time zone,
	"search_vector" "tsvector" GENERATED ALWAYS AS (setweight(to_tsvector('simple', az_norm(coalesce(title->>'az','') || ' ' || coalesce(title->>'en','') || ' ' || coalesce(title->>'ru',''))), 'A')
        || setweight(to_tsvector('simple', az_norm(coalesce(excerpt->>'az','') || ' ' || coalesce(excerpt->>'en','') || ' ' || coalesce(excerpt->>'ru',''))), 'B')) STORED,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "news_images" (
	"news_id" uuid NOT NULL,
	"media_id" uuid NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "news_images_news_id_media_id_pk" PRIMARY KEY("news_id","media_id")
);
--> statement-breakpoint
ALTER TABLE "news" ADD CONSTRAINT "news_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news" ADD CONSTRAINT "news_factory_id_factories_id_fk" FOREIGN KEY ("factory_id") REFERENCES "public"."factories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_images" ADD CONSTRAINT "news_images_news_id_news_id_fk" FOREIGN KEY ("news_id") REFERENCES "public"."news"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_images" ADD CONSTRAINT "news_images_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "banners_slot_idx" ON "banners" USING btree ("slot","sort");--> statement-breakpoint
CREATE UNIQUE INDEX "news_slug_az_idx" ON "news" USING btree (("slug"->>'az'));--> statement-breakpoint
CREATE UNIQUE INDEX "news_slug_en_idx" ON "news" USING btree (("slug"->>'en'));--> statement-breakpoint
CREATE UNIQUE INDEX "news_slug_ru_idx" ON "news" USING btree (("slug"->>'ru'));--> statement-breakpoint
CREATE INDEX "news_search_gin" ON "news" USING gin ("search_vector") WHERE "news"."published_at" is not null;--> statement-breakpoint
CREATE INDEX "news_published_idx" ON "news" USING btree ("published_at" DESC NULLS FIRST,"id" DESC NULLS FIRST) WHERE "news"."published_at" is not null;--> statement-breakpoint
CREATE INDEX "news_cover_idx" ON "news" USING btree ("cover_id");--> statement-breakpoint
CREATE INDEX "news_factory_idx" ON "news" USING btree ("factory_id") WHERE "news"."factory_id" is not null;--> statement-breakpoint
CREATE INDEX "news_images_media_idx" ON "news_images" USING btree ("media_id");
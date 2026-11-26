-- Axtarış (4-cü addım): Azərbaycan hərflərini ASCII-yə endirən funksiya (`Şəki` = `seki`), pg_trgm və ad üzrə indeks.
-- JS tərəfi: src/features/search/normalize.ts (azNormalize); eyni 15 hərf → 15 hərf xəritəsi.
CREATE OR REPLACE FUNCTION az_norm(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  AS $$ SELECT lower(translate($1, 'ƏəIıİÖöÜüĞğŞşÇç', 'eeiiioouuggsscc')) $$;--> statement-breakpoint
-- pg_trgm hostinqdə (cPanel) olmaya bilər: yoxdursa miqrasiya yenə də bitir, axtarış prefiks indeksi ilə işləyir.
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_trgm qurulmadı (%), prefiks indeksi istifadə olunacaq', SQLERRM;
END $$;--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
    CREATE INDEX IF NOT EXISTS factories_name_trgm_idx ON factories USING gin (az_norm(name) gin_trgm_ops) WHERE status = 'published';
  ELSE
    CREATE INDEX IF NOT EXISTS factories_name_prefix_idx ON factories USING btree (az_norm(name) text_pattern_ops) WHERE status = 'published';
  END IF;
END $$;

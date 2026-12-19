-- Schema drift found while proving a fresh migrate + seed (CAT-004 live check).
--
-- `src/db/schema.ts` already declared these columns, but no earlier migration created them, so a
-- database built from `drizzle/` alone failed on `db:seed` with
-- `column "meta_title" of relation "products" does not exist`.
-- Idempotent so it applies cleanly to databases that already got the columns via drizzle-kit push.

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "meta_title" varchar(200);
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "meta_description" text;

ALTER TABLE "wishlists" ADD COLUMN IF NOT EXISTS "notify_price_drop" boolean NOT NULL DEFAULT true;
ALTER TABLE "wishlists" ADD COLUMN IF NOT EXISTS "notify_back_in_stock" boolean NOT NULL DEFAULT true;
ALTER TABLE "wishlists" ADD COLUMN IF NOT EXISTS "last_notified_price" numeric(12, 2);
ALTER TABLE "wishlists" ADD COLUMN IF NOT EXISTS "last_back_in_stock_notified_at" timestamp;

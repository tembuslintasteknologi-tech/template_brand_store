-- Product video column (CAT-004).
--
-- The gallery already lived in `products.images` (jsonb), but there was nowhere to store the one
-- product video the upload endpoint returns. Idempotent so it applies cleanly to databases that
-- already got the column through `drizzle-kit push`.

ALTER TABLE products ADD COLUMN IF NOT EXISTS video_url text;

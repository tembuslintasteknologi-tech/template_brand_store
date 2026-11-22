-- Review helpful votes and push device tokens.
--
-- Both tables existed in `src/db/schema.ts` and in deployed databases, but no
-- migration file ever created them: they only arrived through `drizzle-kit push`.
-- A fresh install from `drizzle/*.sql` was therefore missing them, and the review
-- helpful-vote endpoint plus the push notification service failed on a new
-- database. Kept idempotent because existing databases already have the tables.

CREATE TABLE IF NOT EXISTS review_helpful_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT review_helpful_votes_review_id_reviews_id_fk
    FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE,
  CONSTRAINT review_helpful_votes_user_id_users_id_fk
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS review_helpful_review_user_idx
  ON review_helpful_votes (review_id, user_id);

CREATE INDEX IF NOT EXISTS review_helpful_review_idx
  ON review_helpful_votes (review_id);

CREATE TABLE IF NOT EXISTS user_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  platform varchar(20) NOT NULL,
  token text NOT NULL,
  device_name varchar(150),
  app_version varchar(50),
  is_active boolean NOT NULL DEFAULT true,
  last_used_at timestamp NOT NULL DEFAULT now(),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT user_devices_user_id_users_id_fk
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT user_devices_token_unique UNIQUE (token)
);

CREATE INDEX IF NOT EXISTS user_devices_user_idx ON user_devices (user_id);

CREATE INDEX IF NOT EXISTS user_devices_platform_idx ON user_devices (platform);

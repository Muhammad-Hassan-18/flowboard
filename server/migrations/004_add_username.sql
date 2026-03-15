-- FlowBoard — Add username column to users
-- Username: 3-30 chars, alphanumeric + underscores, case-insensitive unique

ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(30);

-- Backfill existing users with email prefix as username
UPDATE users
SET username = LOWER(REPLACE(SPLIT_PART(email, '@', 1), '.', '_'))
WHERE username IS NULL;

-- Ensure uniqueness for any collisions by appending random suffix
DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN (
    SELECT id, username FROM users
    WHERE username IN (
      SELECT username FROM users GROUP BY username HAVING COUNT(*) > 1
    )
    ORDER BY created_at ASC
  ) LOOP
    UPDATE users SET username = rec.username || '_' || LEFT(id::text, 4) WHERE id = rec.id;
  END LOOP;
END $$;

-- Now add NOT NULL constraint
ALTER TABLE users ALTER COLUMN username SET NOT NULL;

-- Case-insensitive unique index
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users(LOWER(username));

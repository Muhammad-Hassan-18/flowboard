-- FlowBoard — Guest Mode Schema Additions
-- Adds guest user support with auto-expiry

-- Add guest columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_guest BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS guest_expires_at TIMESTAMP WITH TIME ZONE;

-- Index for cleanup job
CREATE INDEX IF NOT EXISTS idx_users_guest_expires ON users(guest_expires_at) WHERE is_guest = true;

-- FlowBoard — Add archived status and completed_at tracking
-- Adds 'archived' to task_status enum and completed_at timestamp

ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'archived';

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;

-- Index for the archive cleanup job
CREATE INDEX IF NOT EXISTS idx_tasks_completed_at ON tasks(completed_at) WHERE status = 'done';

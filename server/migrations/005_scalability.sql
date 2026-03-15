-- FlowBoard — Database Scalability Improvements
-- Composite indexes for common query patterns

-- Tasks composite indexes
CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON tasks(user_id, status);
CREATE INDEX IF NOT EXISTS idx_tasks_user_priority ON tasks(user_id, priority);
CREATE INDEX IF NOT EXISTS idx_tasks_user_created ON tasks(user_id, created_at DESC);

-- Projects composite indexes
CREATE INDEX IF NOT EXISTS idx_projects_user_created ON projects(user_id, created_at DESC);

-- Habits composite indexes
CREATE INDEX IF NOT EXISTS idx_habits_user_created ON habits(user_id, created_at DESC);

-- Habit logs date index
CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(log_date);

-- Refresh tokens expiry index for cleanup
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires ON refresh_tokens(expires_at);

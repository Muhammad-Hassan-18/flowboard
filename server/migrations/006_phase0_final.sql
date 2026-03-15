-- FlowBoard — Phase 0 Final: Migration 006
-- Run: psql -U postgres -d flowboard_db -f migrations/006_phase0_final.sql

-- ============================================
-- 1. Add 'missed' to task_status enum
-- ============================================
DO $$ BEGIN
    ALTER TYPE task_status ADD VALUE IF NOT EXISTS 'missed';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ============================================
-- 2. Projects: add deadline + status
-- ============================================
ALTER TABLE projects ADD COLUMN IF NOT EXISTS due_date DATE;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active';

CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(user_id, status);
CREATE INDEX IF NOT EXISTS idx_projects_due ON projects(user_id, due_date);

-- ============================================
-- 3. Habits: add frequency + frequency_days
-- ============================================
ALTER TABLE habits ADD COLUMN IF NOT EXISTS frequency VARCHAR(20) DEFAULT 'daily';
ALTER TABLE habits ADD COLUMN IF NOT EXISTS frequency_days VARCHAR(20);
-- frequency_days stores comma-separated day numbers: 1=Mon, 2=Tue, ..., 7=Sun
-- null means every day (when frequency='daily')
-- e.g. '1,3,5' = Mon, Wed, Fri

-- ============================================
-- 4. Habit Logs: add optional note
-- ============================================
ALTER TABLE habit_logs ADD COLUMN IF NOT EXISTS note TEXT;

-- ============================================
-- 5. Users: add theme preference
-- ============================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS theme VARCHAR(10) DEFAULT 'dark';

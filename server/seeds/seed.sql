-- FlowBoard Seed Data
-- Run after migration: psql -U postgres -d flowboard_db -f seeds/seed.sql

-- Insert a demo user (password: "password123" hashed with bcrypt)
INSERT INTO users (id, name, email, password_hash) VALUES
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Demo User', 'demo@flowboard.app',
   '$2a$12$LJ3m4ys3uz2cOIF.bfEzEeG3OHbXiHOKGNpfNmLFMYqs0BdXEseAa')
ON CONFLICT (email) DO NOTHING;

-- Insert sample projects
INSERT INTO projects (id, user_id, name, description, color) VALUES
  ('b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Website Redesign', 'Complete redesign of the company website', '#6366f1'),
  ('b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Mobile App', 'React Native mobile application', '#f43f5e'),
  ('b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Marketing Campaign', 'Q2 marketing campaigns', '#10b981')
ON CONFLICT DO NOTHING;

-- Insert sample tasks
INSERT INTO tasks (user_id, project_id, title, description, due_date, due_time, priority, status) VALUES
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Design homepage mockup', 'Create Figma mockup for the new homepage', CURRENT_DATE, '14:00', 'high', 'in_progress'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Setup CI/CD pipeline', 'Configure GitHub Actions for deployment', CURRENT_DATE + 1, '10:00', 'medium', 'todo'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Implement user authentication', 'Add login/signup with OAuth', CURRENT_DATE + 2, '09:00', 'high', 'todo'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Design navigation flow', 'Create user flow diagram', CURRENT_DATE, '16:30', 'medium', 'todo'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'b3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Write blog post', 'Draft blog post about product updates', CURRENT_DATE + 3, NULL, 'low', 'todo'),
  ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', NULL,
   'Review pull requests', 'Review 3 pending PRs on GitHub', CURRENT_DATE, '11:00', 'high', 'todo')
ON CONFLICT DO NOTHING;

-- Insert sample habits
INSERT INTO habits (id, user_id, name, color, current_streak, longest_streak) VALUES
  ('c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Morning Exercise', '#ef4444', 5, 14),
  ('c2eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Read 30 minutes', '#3b82f6', 12, 30),
  ('c3eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Drink 8 glasses of water', '#10b981', 3, 21),
  ('c4eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
   'Meditate', '#a855f7', 7, 7)
ON CONFLICT DO NOTHING;

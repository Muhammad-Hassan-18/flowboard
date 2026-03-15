const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');
const { generateAccessToken } = require('../src/utils/jwt');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
  pool: { end: jest.fn() },
}));

const userId = '550e8400-e29b-41d4-a716-446655440000';
const token = generateAccessToken({ id: userId, email: 'test@example.com' });
const projectId = 'b10e8400-e29b-41d4-a716-446655440000';

describe('Project New Features', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  // ============================================
  // POST /api/projects/:id/archive
  // ============================================
  describe('POST /api/projects/:id/archive', () => {
    it('should archive a project', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: projectId, name: 'Test', status: 'archived' }],
      });

      const res = await request(app)
        .post(`/api/projects/${projectId}/archive`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('archived');
    });

    it('should return 404 for non-existent project', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post(`/api/projects/${projectId}/archive`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });

  // ============================================
  // GET /api/projects/:id/check-complete
  // ============================================
  describe('GET /api/projects/:id/check-complete', () => {
    it('should return true when all tasks are done', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ total: '3', done: '3' }],
      });

      const res = await request(app)
        .get(`/api/projects/${projectId}/check-complete`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.all_tasks_done).toBe(true);
    });

    it('should return false when tasks are incomplete', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ total: '5', done: '2' }],
      });

      const res = await request(app)
        .get(`/api/projects/${projectId}/check-complete`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.all_tasks_done).toBe(false);
    });
  });

  // ============================================
  // GET /api/projects with status filter
  // ============================================
  describe('GET /api/projects?status=', () => {
    it('should filter projects by status', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: projectId, name: 'Active Project', status: 'active', total_tasks: 0, completed_tasks: 0, missed_tasks: 0, in_progress_tasks: 0 }],
      });

      const res = await request(app)
        .get('/api/projects?status=active')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.projects).toHaveLength(1);
    });
  });

  // ============================================
  // POST /api/projects with due_date and status
  // ============================================
  describe('POST /api/projects with due_date', () => {
    it('should create project with due_date and status', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: projectId, name: 'Deadline Project', due_date: '2026-04-01', status: 'active', color: '#6366f1' }],
      });

      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Deadline Project', color: '#6366f1', due_date: '2026-04-01', status: 'active' });

      expect(res.status).toBe(201);
      expect(res.body.data.project.due_date).toBe('2026-04-01');
    });
  });
});

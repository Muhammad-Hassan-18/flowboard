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

describe('Task New Features', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  // ============================================
  // GET /api/tasks with sort and date range
  // ============================================
  describe('GET /api/tasks with sort', () => {
    it('should accept sort_by=priority', async () => {
      db.query
        .mockResolvedValueOnce({
          rows: [
            { id: '1', title: 'High', priority: 'high', status: 'todo' },
            { id: '2', title: 'Low', priority: 'low', status: 'todo' },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ count: '2' }] });

      const res = await request(app)
        .get('/api/tasks?sort_by=priority&sort_order=desc')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.tasks).toHaveLength(2);
    });

    it('should accept sort_by=due_date', async () => {
      db.query
        .mockResolvedValueOnce({
          rows: [{ id: '1', title: 'Task', priority: 'medium', status: 'todo' }],
        })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] });

      const res = await request(app)
        .get('/api/tasks?sort_by=due_date&sort_order=asc')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
    });

    it('should accept sort_by=title', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '0' }] });

      const res = await request(app)
        .get('/api/tasks?sort_by=title&sort_order=asc')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
    });
  });

  describe('GET /api/tasks with date range', () => {
    it('should accept date_from and date_to filters', async () => {
      db.query
        .mockResolvedValueOnce({
          rows: [{ id: '1', title: 'Ranged Task', priority: 'medium', status: 'todo', due_date: '2026-03-15' }],
        })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] });

      const res = await request(app)
        .get('/api/tasks?date_from=2026-03-01&date_to=2026-03-31')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.tasks).toHaveLength(1);
    });
  });

  // ============================================
  // GET /api/tasks with missed status filter
  // ============================================
  describe('GET /api/tasks?status=missed', () => {
    it('should filter tasks by missed status', async () => {
      db.query
        .mockResolvedValueOnce({
          rows: [
            { id: '1', title: 'Missed Task', priority: 'high', status: 'missed' },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] });

      const res = await request(app)
        .get('/api/tasks?status=missed')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.tasks).toHaveLength(1);
      expect(res.body.data.tasks[0].status).toBe('missed');
    });
  });

  // ============================================
  // PUT /api/tasks/:id — mark missed task as done
  // ============================================
  describe('PUT /api/tasks/:id — missed to done', () => {
    it('should allow marking a missed task as done (completed late)', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: '1', title: 'Late Task', status: 'done', priority: 'high' }],
      });

      const res = await request(app)
        .put('/api/tasks/1')
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'done' });

      expect(res.status).toBe(200);
    });
  });

  // ============================================
  // Task creation with all new fields
  // ============================================
  describe('POST /api/tasks with all fields', () => {
    it('should create a task with all fields', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: '1', title: 'Full Task', description: 'desc', due_date: '2026-03-20', due_time: '14:30', priority: 'high', status: 'todo' }],
      });

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Full Task', description: 'desc', due_date: '2026-03-20', due_time: '14:30', priority: 'high', status: 'todo' });

      expect(res.status).toBe(201);
      expect(res.body.data.task.priority).toBe('high');
    });
  });
});

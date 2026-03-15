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

describe('Notification Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // POST /api/notifications/subscribe
  // ============================================
  describe('POST /api/notifications/subscribe', () => {
    it('should save push subscription', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [] })  // delete existing
        .mockResolvedValueOnce({              // insert new
          rows: [{ id: '1', user_id: userId, subscription: '{}' }],
        });

      const res = await request(app)
        .post('/api/notifications/subscribe')
        .set('Authorization', `Bearer ${token}`)
        .send({
          subscription: {
            endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
            keys: { p256dh: 'testkey', auth: 'testauth' },
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should fail without subscription object', async () => {
      const res = await request(app)
        .post('/api/notifications/subscribe')
        .set('Authorization', `Bearer ${token}`)
        .send({});

      expect(res.status).toBe(400);
    });

    it('should fail without auth', async () => {
      const res = await request(app)
        .post('/api/notifications/subscribe')
        .send({ subscription: { endpoint: 'https://test.com' } });

      expect(res.status).toBe(401);
    });
  });

  // ============================================
  // DELETE /api/notifications/unsubscribe
  // ============================================
  describe('DELETE /api/notifications/unsubscribe', () => {
    it('should remove push subscription', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .delete('/api/notifications/unsubscribe')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should fail without auth', async () => {
      const res = await request(app)
        .delete('/api/notifications/unsubscribe');

      expect(res.status).toBe(401);
    });
  });
});

describe('Dashboard Endpoint', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // GET /api/dashboard
  // ============================================
  describe('GET /api/dashboard', () => {
    it('should return aggregated dashboard data', async () => {
      // findToday
      db.query.mockResolvedValueOnce({
        rows: [{ id: '1', title: 'Today Task', status: 'todo', priority: 'high' }],
      });
      // findUpcoming
      db.query.mockResolvedValueOnce({
        rows: [{ id: '2', title: 'Upcoming Task', status: 'todo', priority: 'medium' }],
      });
      // countByStatus
      db.query.mockResolvedValueOnce({
        rows: [
          { status: 'todo', count: 5 },
          { status: 'in_progress', count: 2 },
          { status: 'done', count: 8 },
        ],
      });
      // findAll projects
      db.query.mockResolvedValueOnce({
        rows: [{ id: '1', name: 'Project 1', total_tasks: 3, completed_tasks: 1, missed_tasks: 0, in_progress_tasks: 0 }],
      });
      // findAll habits
      db.query.mockResolvedValueOnce({
        rows: [{ id: '1', name: 'Exercise', completed_today: true }],
      });
      // getProductivityStats — completed today
      db.query.mockResolvedValueOnce({ rows: [{ count: 3 }] });
      // getProductivityStats — total due today
      db.query.mockResolvedValueOnce({ rows: [{ count: 5 }] });
      // getProductivityStats — most productive day
      db.query.mockResolvedValueOnce({ rows: [{ day: '2026-03-13', count: 5 }] });
      // getTopStreaks
      db.query.mockResolvedValueOnce({
        rows: [{ id: '1', name: 'Exercise', color: '#10b981', current_streak: 7, longest_streak: 14 }],
      });

      const res = await request(app)
        .get('/api/dashboard')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.dashboard).toHaveProperty('today');
      expect(res.body.data.dashboard).toHaveProperty('upcoming');
      expect(res.body.data.dashboard).toHaveProperty('stats');
      expect(res.body.data.dashboard).toHaveProperty('projects');
      expect(res.body.data.dashboard).toHaveProperty('habits');
      expect(res.body.data.dashboard).toHaveProperty('productivity');
      expect(res.body.data.dashboard.stats).toEqual({ todo: 5, in_progress: 2, done: 8, missed: 0 });
      expect(res.body.data.dashboard.habits.completedToday).toBe(1);
      expect(res.body.data.dashboard.habits.topStreaks).toBeDefined();
      expect(res.body.data.dashboard.productivity.score).toBe(60);
    });

    it('should fail without auth', async () => {
      const res = await request(app).get('/api/dashboard');
      expect(res.status).toBe(401);
    });
  });
});

describe('Health Check & 404', () => {
  it('should return health check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('FlowBoard');
  });

  it('should return 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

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
const habitId = 'c20e8400-e29b-41d4-a716-446655440000';

describe('Habit New Features', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  // ============================================
  // POST /api/habits with frequency
  // ============================================
  describe('POST /api/habits with frequency', () => {
    it('should create habit with daily frequency', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: habitId, name: 'Exercise', color: '#10b981', frequency: 'daily', frequency_days: null }],
      });

      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Exercise', color: '#10b981', frequency: 'daily' });

      expect(res.status).toBe(201);
      expect(res.body.data.habit.frequency).toBe('daily');
    });

    it('should create habit with specific days', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: habitId, name: 'Gym', color: '#3b82f6', frequency: 'specific_days', frequency_days: '1,3,5' }],
      });

      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Gym', color: '#3b82f6', frequency: 'specific_days', frequency_days: '1,3,5' });

      expect(res.status).toBe(201);
      expect(res.body.data.habit.frequency_days).toBe('1,3,5');
    });
  });

  // ============================================
  // POST /api/habits/:id/toggle with note
  // ============================================
  describe('POST /api/habits/:id/toggle with note', () => {
    it('should toggle with a note', async () => {
      // findById
      db.query.mockResolvedValueOnce({
        rows: [{ id: habitId, name: 'Exercise', user_id: userId }],
      });
      // toggleLog - check existing
      db.query.mockResolvedValueOnce({ rows: [] });
      // toggleLog - insert
      db.query.mockResolvedValueOnce({ rows: [{ id: '1' }] });
      // update streak
      db.query.mockResolvedValueOnce({ rows: [{ current_streak: 5, longest_streak: 10 }] });

      const res = await request(app)
        .post(`/api/habits/${habitId}/toggle`)
        .set('Authorization', `Bearer ${token}`)
        .send({ note: 'Great workout today!' });

      expect(res.status).toBe(200);
    });
  });

  // ============================================
  // GET /api/habits/:id/history
  // ============================================
  describe('GET /api/habits/:id/history', () => {
    it('should return completion history', async () => {
      // findById
      db.query.mockResolvedValueOnce({
        rows: [{ id: habitId, name: 'Exercise', user_id: userId }],
      });
      // getCompletionHistory
      db.query.mockResolvedValueOnce({
        rows: [
          { log_date: '2026-03-13', completed: true },
          { log_date: '2026-03-12', completed: true },
          { log_date: '2026-03-11', completed: false },
        ],
      });

      const res = await request(app)
        .get(`/api/habits/${habitId}/history`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.history).toHaveLength(3);
    });

    it('should fail without auth', async () => {
      const res = await request(app).get(`/api/habits/${habitId}/history`);
      expect(res.status).toBe(401);
    });
  });

  // ============================================
  // GET /api/habits/weekly-report
  // ============================================
  describe('GET /api/habits/weekly-report', () => {
    it('should return weekly report', async () => {
      db.query.mockResolvedValueOnce({
        rows: [
          { habit_id: habitId, name: 'Exercise', completed_days: 5, expected_days: 7 },
        ],
      });

      const res = await request(app)
        .get('/api/habits/weekly-report')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.report).toHaveLength(1);
      expect(res.body.data.report[0].completed_days).toBe(5);
    });

    it('should fail without auth', async () => {
      const res = await request(app).get('/api/habits/weekly-report');
      expect(res.status).toBe(401);
    });
  });
});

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

const sampleHabit = {
  id: 'c10e8400-e29b-41d4-a716-446655440000',
  user_id: userId,
  name: 'Morning Exercise',
  color: '#ef4444',
  current_streak: 5,
  longest_streak: 14,
  completed_today: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe('Habit Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // GET /api/habits
  // ============================================
  describe('GET /api/habits', () => {
    it('should return all habits with today\'s status', async () => {
      db.query.mockResolvedValueOnce({ rows: [sampleHabit] });

      const res = await request(app)
        .get('/api/habits')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.habits).toHaveLength(1);
      expect(res.body.data.habits[0].name).toBe('Morning Exercise');
      expect(res.body.data.habits[0]).toHaveProperty('completed_today');
    });

    it('should fail without auth', async () => {
      const res = await request(app).get('/api/habits');
      expect(res.status).toBe(401);
    });
  });

  // ============================================
  // POST /api/habits
  // ============================================
  describe('POST /api/habits', () => {
    it('should create a habit', async () => {
      db.query.mockResolvedValueOnce({ rows: [sampleHabit] });

      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Morning Exercise', color: '#ef4444' });

      expect(res.status).toBe(201);
      expect(res.body.data.habit.name).toBe('Morning Exercise');
    });

    it('should fail without name', async () => {
      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${token}`)
        .send({ color: '#ef4444' });

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // PUT /api/habits/:id
  // ============================================
  describe('PUT /api/habits/:id', () => {
    it('should update a habit', async () => {
      const updated = { ...sampleHabit, name: 'Evening Exercise' };
      db.query.mockResolvedValueOnce({ rows: [updated] });

      const res = await request(app)
        .put(`/api/habits/${sampleHabit.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Evening Exercise' });

      expect(res.status).toBe(200);
      expect(res.body.data.habit.name).toBe('Evening Exercise');
    });

    it('should return 404 for non-existent habit', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .put('/api/habits/550e8400-e29b-41d4-a716-446655440099')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated' });

      expect(res.status).toBe(404);
    });
  });

  // ============================================
  // DELETE /api/habits/:id
  // ============================================
  describe('DELETE /api/habits/:id', () => {
    it('should delete a habit', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: sampleHabit.id }] });

      const res = await request(app)
        .delete(`/api/habits/${sampleHabit.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 404 for non-existent habit', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .delete('/api/habits/550e8400-e29b-41d4-a716-446655440099')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });

  // ============================================
  // POST /api/habits/:id/toggle
  // ============================================
  describe('POST /api/habits/:id/toggle', () => {
    it('should toggle habit completion (complete)', async () => {
      // findById
      db.query.mockResolvedValueOnce({ rows: [sampleHabit] });
      // toggleLog -> check existing log
      db.query.mockResolvedValueOnce({ rows: [] });
      // insert log
      db.query.mockResolvedValueOnce({ rows: [] });
      // recalculate streak
      db.query.mockResolvedValueOnce({ rows: [{ streak: '6' }] });
      // update streak
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post(`/api/habits/${sampleHabit.id}/toggle`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('completed');
    });

    it('should toggle habit completion (uncomplete)', async () => {
      // findById
      db.query.mockResolvedValueOnce({ rows: [sampleHabit] });
      // toggleLog -> check existing log (found)
      db.query.mockResolvedValueOnce({ rows: [{ id: '1' }] });
      // delete log
      db.query.mockResolvedValueOnce({ rows: [] });
      // recalculate streak
      db.query.mockResolvedValueOnce({ rows: [{ streak: '4' }] });
      // update streak
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post(`/api/habits/${sampleHabit.id}/toggle`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.completed).toBe(false);
    });

    it('should return 404 if habit not found', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/habits/550e8400-e29b-41d4-a716-446655440099/toggle')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });

  // ============================================
  // GET /api/habits/:id/logs
  // ============================================
  describe('GET /api/habits/:id/logs', () => {
    it('should return habit logs', async () => {
      // findById
      db.query.mockResolvedValueOnce({ rows: [sampleHabit] });
      // getLogs
      db.query.mockResolvedValueOnce({
        rows: [
          { log_date: '2026-03-12', completed: true },
          { log_date: '2026-03-11', completed: true },
        ],
      });

      const res = await request(app)
        .get(`/api/habits/${sampleHabit.id}/logs`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.logs).toHaveLength(2);
    });

    it('should return 404 if habit not found', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .get('/api/habits/550e8400-e29b-41d4-a716-446655440099/logs')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });
});

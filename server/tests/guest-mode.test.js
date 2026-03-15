const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');
const { generateAccessToken } = require('../src/utils/jwt');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
  pool: { end: jest.fn() },
}));

const guestUser = {
  id: 'g00e8400-e29b-41d4-a716-446655440000',
  name: 'Guest User',
  email: 'guest_abc12345@flowboard.guest',
  is_guest: true,
  guest_expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  created_at: new Date().toISOString(),
};

describe('Guest Mode Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // POST /api/auth/guest — Create Guest Session
  // ============================================
  describe('POST /api/auth/guest', () => {
    it('should create a guest session with a temporary user', async () => {
      // createGuest
      db.query.mockResolvedValueOnce({ rows: [guestUser] });
      // saveRefreshToken
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/auth/guest')
        .send();

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.is_guest).toBe(true);
      expect(res.body.data.user.guest_expires_at).toBeDefined();
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
    });
  });

  // ============================================
  // Guest using protected routes (tasks, projects, habits)
  // ============================================
  describe('Guest using protected features', () => {
    it('guest should be able to create tasks', async () => {
      const guestToken = generateAccessToken({ id: guestUser.id, email: guestUser.email });
      const task = { id: 't1', user_id: guestUser.id, title: 'Guest Task', status: 'todo', priority: 'medium' };
      db.query.mockResolvedValueOnce({ rows: [task] }); // create

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ title: 'Guest Task' });

      expect(res.status).toBe(201);
      expect(res.body.data.task.title).toBe('Guest Task');
    });

    it('guest should be able to create projects', async () => {
      const guestToken = generateAccessToken({ id: guestUser.id, email: guestUser.email });
      const project = { id: 'p1', user_id: guestUser.id, name: 'Guest Project', color: '#6366f1' };
      db.query.mockResolvedValueOnce({ rows: [project] });

      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ name: 'Guest Project' });

      expect(res.status).toBe(201);
      expect(res.body.data.project.name).toBe('Guest Project');
    });

    it('guest should be able to create habits', async () => {
      const guestToken = generateAccessToken({ id: guestUser.id, email: guestUser.email });
      const habit = { id: 'h1', user_id: guestUser.id, name: 'Guest Habit', color: '#10b981' };
      db.query.mockResolvedValueOnce({ rows: [habit] });

      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ name: 'Guest Habit' });

      expect(res.status).toBe(201);
      expect(res.body.data.habit.name).toBe('Guest Habit');
    });
  });

  // ============================================
  // POST /api/auth/register — Guest → Registered migration
  // ============================================
  describe('POST /api/auth/register (guest migration)', () => {
    it('should convert guest to registered user preserving data', async () => {
      const guestToken = generateAccessToken({ id: guestUser.id, email: guestUser.email });

      // findByEmail (check new email doesn't exist)
      db.query.mockResolvedValueOnce({ rows: [] });
      // checkUsernameAvailable
      db.query.mockResolvedValueOnce({ rows: [] });
      // convertGuestToUser
      db.query.mockResolvedValueOnce({
        rows: [{
          id: guestUser.id,
          name: 'Real User',
          username: 'realuser',
          email: 'real@example.com',
          is_guest: false,
          created_at: new Date().toISOString(),
        }],
      });
      // deleteAllRefreshTokens (clear old guest tokens)
      db.query.mockResolvedValueOnce({ rows: [] });
      // saveRefreshToken (new)
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ name: 'Real User', username: 'realuser', email: 'real@example.com', password: 'password123' });

      expect(res.status).toBe(201);
      expect(res.body.data.user.is_guest).toBe(false);
      expect(res.body.data.user.email).toBe('real@example.com');
      expect(res.body.data.user.id).toBe(guestUser.id); // Same user ID = data preserved
    });

    it('should fail if email already taken by another user', async () => {
      const guestToken = generateAccessToken({ id: guestUser.id, email: guestUser.email });

      // findByEmail returns a different user
      db.query.mockResolvedValueOnce({
        rows: [{ id: 'different-user-id', email: 'taken@example.com' }],
      });

      const res = await request(app)
        .post('/api/auth/register')
        .set('Authorization', `Bearer ${guestToken}`)
        .send({ name: 'Real User', username: 'realuser', email: 'taken@example.com', password: 'password123' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });
  });

  // ============================================
  // GET /api/auth/me — Guest profile check
  // ============================================
  describe('GET /api/auth/me (guest)', () => {
    it('should return guest user profile with is_guest flag', async () => {
      const guestToken = generateAccessToken({ id: guestUser.id, email: guestUser.email });

      db.query.mockResolvedValueOnce({ rows: [guestUser] });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${guestToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.is_guest).toBe(true);
      expect(res.body.data.user.guest_expires_at).toBeDefined();
    });
  });
});

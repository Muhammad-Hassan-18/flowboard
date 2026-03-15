const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');
const { generateAccessToken } = require('../src/utils/jwt');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
  pool: { end: jest.fn() },
}));

describe('Username Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // GET /api/users/check-username/:username
  // ============================================
  describe('GET /api/users/check-username/:username', () => {
    it('should return available for unused username', async () => {
      db.query.mockResolvedValueOnce({ rows: [] }); // no matching user

      const res = await request(app)
        .get('/api/users/check-username/newuser123');

      expect(res.status).toBe(200);
      expect(res.body.data.available).toBe(true);
      expect(res.body.data.username).toBe('newuser123');
    });

    it('should return unavailable for taken username', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: '1' }] }); // found

      const res = await request(app)
        .get('/api/users/check-username/existinguser');

      expect(res.status).toBe(200);
      expect(res.body.data.available).toBe(false);
    });

    it('should reject username shorter than 3 chars', async () => {
      const res = await request(app)
        .get('/api/users/check-username/ab');

      expect(res.status).toBe(400);
    });

    it('should reject username with invalid characters', async () => {
      const res = await request(app)
        .get('/api/users/check-username/user@name');

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // GET /api/users/search?q=query
  // ============================================
  describe('GET /api/users/search', () => {
    it('should search users by query', async () => {
      const token = generateAccessToken({ id: 'user1', email: 'test@example.com' });
      db.query.mockResolvedValueOnce({
        rows: [
          { id: 'u1', name: 'John Doe', username: 'johndoe', created_at: new Date().toISOString() },
          { id: 'u2', name: 'John Smith', username: 'johnsmith', created_at: new Date().toISOString() },
        ],
      });

      const res = await request(app)
        .get('/api/users/search?q=john')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.users).toHaveLength(2);
      expect(res.body.data.count).toBe(2);
    });

    it('should reject query shorter than 2 chars', async () => {
      const token = generateAccessToken({ id: 'user1', email: 'test@example.com' });

      const res = await request(app)
        .get('/api/users/search?q=a')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
    });

    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/users/search?q=john');

      expect(res.status).toBe(401);
    });
  });

  // ============================================
  // Username validation on register
  // ============================================
  describe('Username validation on register', () => {
    it('should fail registration with missing username', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(400);
    });

    it('should fail registration with username containing special chars', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'user@name!', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(400);
    });

    it('should fail registration with username too short', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'ab', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(400);
    });
  });
});

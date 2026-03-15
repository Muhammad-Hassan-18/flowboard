const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');
const { hashPassword } = require('../src/utils/hash');
const { generateAccessToken, generateRefreshToken } = require('../src/utils/jwt');

// Mock the database module
jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
  pool: { end: jest.fn() },
}));

describe('Auth Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // POST /api/auth/register
  // ============================================
  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      // Mock: no existing user found
      db.query
        .mockResolvedValueOnce({ rows: [] }) // findByEmail returns nothing
        .mockResolvedValueOnce({ rows: [] }) // checkUsernameAvailable returns empty (available)
        .mockResolvedValueOnce({              // create user
          rows: [{
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Test User',
            username: 'testuser',
            email: 'test@example.com',
            created_at: new Date().toISOString(),
          }],
        })
        .mockResolvedValueOnce({ rows: [] }); // saveRefreshToken

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test User', username: 'testuser', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user).toHaveProperty('email', 'test@example.com');
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
    });

    it('should fail with duplicate email', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: '1', email: 'test@example.com' }],
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test User', username: 'testuser', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('should fail with invalid input - missing name', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'testuser', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
    });

    it('should fail with password too short', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'testuser', email: 'test@example.com', password: '123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail with invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'testuser', email: 'notanemail', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ============================================
  // POST /api/auth/login
  // ============================================
  describe('POST /api/auth/login', () => {
    it('should login successfully with valid credentials', async () => {
      const hashedPassword = await hashPassword('password123');
      db.query
        .mockResolvedValueOnce({
          rows: [{
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Test User',
            email: 'test@example.com',
            password_hash: hashedPassword,
            created_at: new Date().toISOString(),
          }],
        })
        .mockResolvedValueOnce({ rows: [] }); // saveRefreshToken

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
      expect(res.body.data.user.email).toBe('test@example.com');
    });

    it('should fail with wrong password', async () => {
      const hashedPassword = await hashPassword('password123');
      db.query.mockResolvedValueOnce({
        rows: [{
          id: '1',
          email: 'test@example.com',
          password_hash: hashedPassword,
        }],
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'wrongpassword' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should fail with non-existent email', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'noone@example.com', password: 'password123' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should fail with missing email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ password: 'password123' });

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // POST /api/auth/refresh
  // ============================================
  describe('POST /api/auth/refresh', () => {
    it('should refresh tokens successfully', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440000';
      const refreshToken = generateRefreshToken({ id: userId, email: 'test@example.com' });

      db.query
        .mockResolvedValueOnce({              // findRefreshToken
          rows: [{ id: '1', user_id: userId, token: refreshToken, expires_at: new Date(Date.now() + 86400000) }],
        })
        .mockResolvedValueOnce({ rows: [] })  // deleteRefreshToken
        .mockResolvedValueOnce({              // findById
          rows: [{ id: userId, name: 'Test User', email: 'test@example.com', created_at: new Date().toISOString() }],
        })
        .mockResolvedValueOnce({ rows: [] }); // saveRefreshToken (new)

      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
    });

    it('should fail with invalid refresh token', async () => {
      db.query.mockResolvedValueOnce({ rows: [] }); // findRefreshToken returns nothing

      const res = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid-token-string' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should fail with missing refresh token', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .send({});

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // POST /api/auth/logout
  // ============================================
  describe('POST /api/auth/logout', () => {
    it('should logout successfully', async () => {
      const token = generateAccessToken({ id: '550e8400-e29b-41d4-a716-446655440000', email: 'test@example.com' });

      db.query.mockResolvedValueOnce({ rows: [] }); // deleteRefreshToken

      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .send({ refreshToken: 'some-refresh-token' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should fail without auth token', async () => {
      const res = await request(app)
        .post('/api/auth/logout')
        .send({ refreshToken: 'some-refresh-token' });

      expect(res.status).toBe(401);
    });
  });

  // ============================================
  // GET /api/auth/me
  // ============================================
  describe('GET /api/auth/me', () => {
    it('should return current user profile', async () => {
      const userId = '550e8400-e29b-41d4-a716-446655440000';
      const token = generateAccessToken({ id: userId, email: 'test@example.com' });

      db.query.mockResolvedValueOnce({
        rows: [{ id: userId, name: 'Test User', email: 'test@example.com', created_at: new Date().toISOString() }],
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('test@example.com');
    });

    it('should fail with expired token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer expired.token.here');

      expect(res.status).toBe(401);
    });
  });
});

const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
  pool: { end: jest.fn() },
}));

describe('Part D — Form Validation Audit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // Email Validation (stricter)
  // ============================================
  describe('Email validation', () => {
    it('should reject email without TLD (test@email)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'testuser', email: 'test@email', password: 'password123' });

      expect(res.status).toBe(400);
    });

    it('should reject email with no domain (test@)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'testuser', email: 'test@', password: 'password123' });

      expect(res.status).toBe(400);
    });

    it('should reject plain text as email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'testuser', email: 'notanemail', password: 'password123' });

      expect(res.status).toBe(400);
    });

    it('should reject email with single char TLD (test@email.c)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'testuser', email: 'test@email.c', password: 'password123' });

      expect(res.status).toBe(400);
    });

    it('should accept valid email (test@example.com)', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [] })   // findByEmail
        .mockResolvedValueOnce({ rows: [] })   // checkUsernameAvailable
        .mockResolvedValueOnce({               // create user
          rows: [{ id: '1', name: 'Test', username: 'testuser', email: 'test@example.com', created_at: new Date().toISOString() }]
        })
        .mockResolvedValueOnce({ rows: [] });  // saveRefreshToken

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'testuser', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(201);
    });

    it('should reject login with invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'user@bad', password: 'password123' });

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // Password Validation
  // ============================================
  describe('Password validation', () => {
    it('should reject password shorter than 8 chars', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'testuser', email: 'test@example.com', password: '1234567' });

      expect(res.status).toBe(400);
    });

    it('should accept password of exactly 8 chars', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: '1', name: 'Test', username: 'testuser', email: 'test@example.com', created_at: new Date().toISOString() }] })
        .mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'testuser', email: 'test@example.com', password: '12345678' });

      expect(res.status).toBe(201);
    });
  });

  // ============================================
  // Username Validation
  // ============================================
  describe('Username validation', () => {
    it('should reject username with spaces', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'test user', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(400);
    });

    it('should reject username with special chars', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'test@user!', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(400);
    });

    it('should reject username shorter than 3 chars', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', username: 'ab', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // Whitespace-only rejection
  // ============================================
  describe('Whitespace-only input rejection', () => {
    it('should reject name that is only spaces', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: '   ', username: 'testuser', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(400);
    });

    it('should reject missing name field entirely', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: 'testuser', email: 'test@example.com', password: 'password123' });

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // Task title validation (backend)
  // ============================================
  describe('Task creation validation', () => {
    it('should reject task with empty title', async () => {
      const { generateAccessToken } = require('../src/utils/jwt');
      const token = generateAccessToken({ id: 'user1', email: 'test@example.com' });

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: '' });

      expect(res.status).toBe(400);
    });
  });
});

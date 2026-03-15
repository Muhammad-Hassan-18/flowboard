const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');
const bcrypt = require('bcryptjs');
const { generateAccessToken } = require('../src/utils/jwt');

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
  pool: { end: jest.fn() },
}));

const userId = '550e8400-e29b-41d4-a716-446655440000';
const token = generateAccessToken({ id: userId, email: 'test@example.com' });

describe('Profile Endpoints', () => {
  beforeEach(() => { jest.clearAllMocks(); });

  // ============================================
  // GET /api/profile
  // ============================================
  describe('GET /api/profile', () => {
    it('should return user profile', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: userId, email: 'test@example.com', name: 'Test User', username: 'testuser', theme: 'dark', is_guest: false }],
      });
      const res = await request(app).get('/api/profile').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.user.username).toBe('testuser');
      expect(res.body.data.user.theme).toBe('dark');
    });

    it('should fail without auth', async () => {
      const res = await request(app).get('/api/profile');
      expect(res.status).toBe(401);
    });
  });

  // ============================================
  // PUT /api/profile
  // ============================================
  describe('PUT /api/profile', () => {
    it('should update name and username', async () => {
      // findByUsername check — none found (available)
      db.query.mockResolvedValueOnce({ rows: [] });
      // updateProfile
      db.query.mockResolvedValueOnce({
        rows: [{ id: userId, name: 'New Name', username: 'newuser', theme: 'dark' }],
      });

      const res = await request(app).put('/api/profile').set('Authorization', `Bearer ${token}`)
        .send({ name: 'New Name', username: 'newuser' });

      expect(res.status).toBe(200);
      expect(res.body.data.user.name).toBe('New Name');
    });

    it('should update theme', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: userId, name: 'Test', username: 'testuser', theme: 'light' }],
      });

      const res = await request(app).put('/api/profile').set('Authorization', `Bearer ${token}`)
        .send({ theme: 'light' });

      expect(res.status).toBe(200);
    });

    it('should reject invalid theme', async () => {
      const res = await request(app).put('/api/profile').set('Authorization', `Bearer ${token}`)
        .send({ theme: 'neon' });

      expect(res.status).toBe(400);
    });

    it('should reject short username', async () => {
      const res = await request(app).put('/api/profile').set('Authorization', `Bearer ${token}`)
        .send({ username: 'ab' });

      expect(res.status).toBe(400);
    });

    it('should reject taken username', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: 'other-user-id', username: 'taken' }],
      });

      const res = await request(app).put('/api/profile').set('Authorization', `Bearer ${token}`)
        .send({ username: 'taken' });

      expect(res.status).toBe(400);
    });

    it('should reject empty body', async () => {
      const res = await request(app).put('/api/profile').set('Authorization', `Bearer ${token}`)
        .send({});

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // PUT /api/profile/password
  // ============================================
  describe('PUT /api/profile/password', () => {
    it('should change password with correct current password', async () => {
      const hash = await bcrypt.hash('olD_pass1', 12);
      db.query.mockResolvedValueOnce({ rows: [{ password_hash: hash }] }); // getPasswordHash
      db.query.mockResolvedValueOnce({ rows: [] }); // updatePassword

      const res = await request(app).put('/api/profile/password').set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: 'olD_pass1', newPassword: 'newPass123' });

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('changed');
    });

    it('should reject wrong current password', async () => {
      const hash = await bcrypt.hash('correct_pass', 12);
      db.query.mockResolvedValueOnce({ rows: [{ password_hash: hash }] });

      const res = await request(app).put('/api/profile/password').set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: 'wrong_pass', newPassword: 'newPass123' });

      expect(res.status).toBe(400);
    });

    it('should reject short new password', async () => {
      const res = await request(app).put('/api/profile/password').set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: 'old_pass', newPassword: 'short' });

      expect(res.status).toBe(400);
    });

    it('should reject missing fields', async () => {
      const res = await request(app).put('/api/profile/password').set('Authorization', `Bearer ${token}`)
        .send({});

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // GET /api/profile/sessions
  // ============================================
  describe('GET /api/profile/sessions', () => {
    it('should return active sessions', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: 'session-1', created_at: new Date().toISOString() }],
      });

      const res = await request(app).get('/api/profile/sessions').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.sessions).toHaveLength(1);
    });
  });

  // ============================================
  // DELETE /api/profile/sessions/:sessionId
  // ============================================
  describe('DELETE /api/profile/sessions/:sessionId', () => {
    it('should revoke a session', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: 'session-1' }] }); // revokeSession returns deleted row

      const res = await request(app).delete('/api/profile/sessions/session-1').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
    });

    it('should return 404 for non-existent session', async () => {
      db.query.mockResolvedValueOnce({ rows: [], rowCount: 0 }); // revokeSession returns no rows

      const res = await request(app).delete('/api/profile/sessions/fake-id').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(404);
    });
  });

  // ============================================
  // DELETE /api/profile/sessions (revoke all)
  // ============================================
  describe('DELETE /api/profile/sessions', () => {
    it('should revoke all sessions', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).delete('/api/profile/sessions').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
    });
  });

  // ============================================
  // DELETE /api/profile/account
  // ============================================
  describe('DELETE /api/profile/account', () => {
    it('should delete account when username matches', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [{ id: userId, username: 'testuser', email: 'test@example.com', name: 'Test', theme: 'dark', is_guest: false, created_at: new Date(), updated_at: new Date() }] }) // findById
        .mockResolvedValueOnce({ rows: [{ id: userId }] }); // deleteAccount

      const res = await request(app).delete('/api/profile/account').set('Authorization', `Bearer ${token}`)
        .send({ username: 'testuser' });

      expect(res.status).toBe(200);
    });

    it('should reject when username does not match', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: userId, username: 'testuser', email: 'test@example.com', name: 'Test', theme: 'dark' }] });

      const res = await request(app).delete('/api/profile/account').set('Authorization', `Bearer ${token}`)
        .send({ username: 'wrongname' });

      expect(res.status).toBe(400);
    });
  });
});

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

const sampleTask = {
  id: 'a50e8400-e29b-41d4-a716-446655440000',
  user_id: userId,
  project_id: null,
  title: 'Test Task',
  description: 'A test task',
  due_date: '2026-03-15',
  due_time: '14:00:00',
  priority: 'high',
  status: 'todo',
  project_name: null,
  project_color: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe('Task Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // GET /api/tasks
  // ============================================
  describe('GET /api/tasks', () => {
    it('should return paginated tasks', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [sampleTask] })         // main query
        .mockResolvedValueOnce({ rows: [{ count: '1' }] });    // count query

      const res = await request(app)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tasks).toHaveLength(1);
      expect(res.body.data).toHaveProperty('total');
    });

    it('should filter tasks by status', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [sampleTask] })
        .mockResolvedValueOnce({ rows: [{ count: '1' }] });

      const res = await request(app)
        .get('/api/tasks?status=todo')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(db.query).toHaveBeenCalled();
    });

    it('should fail without auth', async () => {
      const res = await request(app).get('/api/tasks');
      expect(res.status).toBe(401);
    });
  });

  // ============================================
  // GET /api/tasks/today
  // ============================================
  describe('GET /api/tasks/today', () => {
    it('should return today\'s tasks', async () => {
      db.query.mockResolvedValueOnce({ rows: [sampleTask] });

      const res = await request(app)
        .get('/api/tasks/today')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.tasks).toBeDefined();
    });
  });

  // ============================================
  // GET /api/tasks/upcoming
  // ============================================
  describe('GET /api/tasks/upcoming', () => {
    it('should return upcoming tasks', async () => {
      db.query.mockResolvedValueOnce({ rows: [sampleTask] });

      const res = await request(app)
        .get('/api/tasks/upcoming')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.tasks).toBeDefined();
    });
  });

  // ============================================
  // GET /api/tasks/:id
  // ============================================
  describe('GET /api/tasks/:id', () => {
    it('should return a single task', async () => {
      db.query.mockResolvedValueOnce({ rows: [sampleTask] });

      const res = await request(app)
        .get(`/api/tasks/${sampleTask.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.task.title).toBe('Test Task');
    });

    it('should return 404 for non-existent task', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .get('/api/tasks/550e8400-e29b-41d4-a716-446655440099')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });

  // ============================================
  // POST /api/tasks
  // ============================================
  describe('POST /api/tasks', () => {
    it('should create a task', async () => {
      db.query.mockResolvedValueOnce({ rows: [sampleTask] });

      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Test Task', priority: 'high', due_date: '2026-03-15', due_time: '14:00' });

      expect(res.status).toBe(201);
      expect(res.body.data.task.title).toBe('Test Task');
    });

    it('should fail without title', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send({ priority: 'high' });

      expect(res.status).toBe(400);
    });

    it('should fail with invalid priority', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Test', priority: 'critical' });

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // PUT /api/tasks/:id
  // ============================================
  describe('PUT /api/tasks/:id', () => {
    it('should update a task', async () => {
      const updated = { ...sampleTask, title: 'Updated Task' };
      db.query.mockResolvedValueOnce({ rows: [updated] });

      const res = await request(app)
        .put(`/api/tasks/${sampleTask.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Updated Task' });

      expect(res.status).toBe(200);
      expect(res.body.data.task.title).toBe('Updated Task');
    });

    it('should return 404 for non-existent task', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .put('/api/tasks/550e8400-e29b-41d4-a716-446655440099')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Updated' });

      expect(res.status).toBe(404);
    });
  });

  // ============================================
  // DELETE /api/tasks/:id
  // ============================================
  describe('DELETE /api/tasks/:id', () => {
    it('should delete a task', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: sampleTask.id }] });

      const res = await request(app)
        .delete(`/api/tasks/${sampleTask.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 404 for non-existent task', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .delete('/api/tasks/550e8400-e29b-41d4-a716-446655440099')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });
});

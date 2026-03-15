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

const sampleProject = {
  id: 'b10e8400-e29b-41d4-a716-446655440000',
  user_id: userId,
  name: 'Test Project',
  description: 'A test project',
  color: '#6366f1',
  total_tasks: 3,
  completed_tasks: 1,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

describe('Project Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // GET /api/projects
  // ============================================
  describe('GET /api/projects', () => {
    it('should return all projects', async () => {
      db.query.mockResolvedValueOnce({ rows: [sampleProject] });

      const res = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.projects).toHaveLength(1);
      expect(res.body.data.projects[0].name).toBe('Test Project');
    });

    it('should fail without auth', async () => {
      const res = await request(app).get('/api/projects');
      expect(res.status).toBe(401);
    });
  });

  // ============================================
  // GET /api/projects/:id
  // ============================================
  describe('GET /api/projects/:id', () => {
    it('should return project with tasks', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [sampleProject] })  // findById
        .mockResolvedValueOnce({ rows: [] });               // tasks

      const res = await request(app)
        .get(`/api/projects/${sampleProject.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.project.name).toBe('Test Project');
      expect(res.body.data.project.tasks).toBeDefined();
    });

    it('should return 404 for non-existent project', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .get('/api/projects/550e8400-e29b-41d4-a716-446655440099')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });

  // ============================================
  // POST /api/projects
  // ============================================
  describe('POST /api/projects', () => {
    it('should create a project', async () => {
      db.query.mockResolvedValueOnce({ rows: [sampleProject] });

      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Test Project', description: 'A test project', color: '#6366f1' });

      expect(res.status).toBe(201);
      expect(res.body.data.project.name).toBe('Test Project');
    });

    it('should fail without name', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({ description: 'No name' });

      expect(res.status).toBe(400);
    });

    it('should fail with invalid color format', async () => {
      const res = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Project', color: 'red' });

      expect(res.status).toBe(400);
    });
  });

  // ============================================
  // PUT /api/projects/:id
  // ============================================
  describe('PUT /api/projects/:id', () => {
    it('should update a project', async () => {
      const updated = { ...sampleProject, name: 'Updated Project' };
      db.query
        .mockResolvedValueOnce({ rows: [updated] })      // update
        .mockResolvedValueOnce({ rows: [{ total: 0, done: 0 }] });  // checkAllTasksDone

      const res = await request(app)
        .put(`/api/projects/${sampleProject.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated Project' });

      expect(res.status).toBe(200);
      expect(res.body.data.project.name).toBe('Updated Project');
      expect(res.body.data.project.all_tasks_done).toBeDefined();
    });

    it('should return 404 for non-existent project', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .put('/api/projects/550e8400-e29b-41d4-a716-446655440099')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated' });

      expect(res.status).toBe(404);
    });
  });

  // ============================================
  // DELETE /api/projects/:id
  // ============================================
  describe('DELETE /api/projects/:id', () => {
    it('should delete a project', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: sampleProject.id }] });

      const res = await request(app)
        .delete(`/api/projects/${sampleProject.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 404 for non-existent project', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .delete('/api/projects/550e8400-e29b-41d4-a716-446655440099')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });
});

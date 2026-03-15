const db = require('../config/db');

const projectModel = {
  async findAll(userId, filters = {}) {
    const conditions = ['p.user_id = $1'];
    const values = [userId];
    let paramIndex = 2;

    // Filter by status (default: exclude archived)
    if (filters.status) {
      conditions.push(`p.status = $${paramIndex++}`);
      values.push(filters.status);
    } else {
      conditions.push(`p.status != 'archived'`);
    }

    const whereClause = conditions.join(' AND ');

    const result = await db.query(
      `SELECT p.*,
        COUNT(t.id)::int as total_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'done')::int as completed_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'missed')::int as missed_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'in_progress')::int as in_progress_tasks
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id AND t.status != 'archived'
       WHERE ${whereClause}
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      values
    );
    return result.rows;
  },

  async findById(id, userId) {
    const result = await db.query(
      `SELECT p.*,
        COUNT(t.id)::int as total_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'done')::int as completed_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'missed')::int as missed_tasks,
        COUNT(t.id) FILTER (WHERE t.status = 'in_progress')::int as in_progress_tasks
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id AND t.status != 'archived'
       WHERE p.id = $1 AND p.user_id = $2
       GROUP BY p.id`,
      [id, userId]
    );
    return result.rows[0] || null;
  },

  async findByIdWithTasks(id, userId) {
    const project = await this.findById(id, userId);
    if (!project) return null;

    const tasksResult = await db.query(
      `SELECT * FROM tasks
       WHERE project_id = $1 AND user_id = $2 AND status != 'archived'
       ORDER BY
         CASE status WHEN 'missed' THEN 0 WHEN 'todo' THEN 1 WHEN 'in_progress' THEN 2 WHEN 'done' THEN 3 END,
         CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
         due_date ASC NULLS LAST`,
      [id, userId]
    );

    return { ...project, tasks: tasksResult.rows };
  },

  async create(userId, projectData) {
    const { name, description, color, due_date, status } = projectData;
    const result = await db.query(
      `INSERT INTO projects (user_id, name, description, color, due_date, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, name, description || null, color, due_date || null, status || 'active']
    );
    return result.rows[0];
  },

  async update(id, userId, updates) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    const allowedFields = ['name', 'description', 'color', 'due_date', 'status'];
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        fields.push(`${field} = $${paramIndex++}`);
        values.push(updates[field]);
      }
    }

    if (fields.length === 0) return null;

    values.push(id, userId);
    const result = await db.query(
      `UPDATE projects SET ${fields.join(', ')}
       WHERE id = $${paramIndex++} AND user_id = $${paramIndex}
       RETURNING *`,
      values
    );
    return result.rows[0] || null;
  },

  async archive(id, userId) {
    const result = await db.query(
      `UPDATE projects SET status = 'archived'
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId]
    );
    return result.rows[0] || null;
  },

  async checkAllTasksDone(id, userId) {
    const result = await db.query(
      `SELECT
        COUNT(*)::int as total,
        COUNT(*) FILTER (WHERE status = 'done')::int as done
       FROM tasks
       WHERE project_id = $1 AND user_id = $2 AND status != 'archived'`,
      [id, userId]
    );
    const { total, done } = result.rows[0];
    return total > 0 && total === done;
  },

  async delete(id, userId) {
    const result = await db.query(
      'DELETE FROM projects WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );
    return result.rows[0] || null;
  },
};

module.exports = projectModel;

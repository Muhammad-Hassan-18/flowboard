const db = require('../config/db');

const taskModel = {
  async findAll(userId, filters = {}) {
    const conditions = ['t.user_id = $1'];
    const values = [userId];
    let paramIndex = 2;

    // Status filter — exclude archived by default
    if (filters.status) {
      conditions.push(`t.status = $${paramIndex++}`);
      values.push(filters.status);
    } else {
      conditions.push(`t.status != 'archived'`);
    }
    if (filters.priority) {
      conditions.push(`t.priority = $${paramIndex++}`);
      values.push(filters.priority);
    }
    if (filters.due_date) {
      conditions.push(`t.due_date = $${paramIndex++}`);
      values.push(filters.due_date);
    }
    if (filters.project_id) {
      conditions.push(`t.project_id = $${paramIndex++}`);
      values.push(filters.project_id);
    }
    // Date range filter
    if (filters.date_from) {
      conditions.push(`t.due_date >= $${paramIndex++}`);
      values.push(filters.date_from);
    }
    if (filters.date_to) {
      conditions.push(`t.due_date <= $${paramIndex++}`);
      values.push(filters.date_to);
    }

    const whereClause = conditions.join(' AND ');
    const filterValues = [...values];

    // Cursor-based pagination
    let cursorClause = '';
    if (filters.after) {
      cursorClause = ` AND t.created_at < $${paramIndex++}`;
      values.push(filters.after);
    }

    // Sorting
    let orderClause;
    const sortOrder = filters.sort_order === 'asc' ? 'ASC' : 'DESC';
    switch (filters.sort_by) {
      case 'due_date':
        orderClause = `t.due_date ${sortOrder} NULLS LAST, t.created_at DESC`;
        break;
      case 'priority':
        orderClause = sortOrder === 'ASC'
          ? `CASE t.priority WHEN 'low' THEN 1 WHEN 'medium' THEN 2 WHEN 'high' THEN 3 END, t.due_date ASC NULLS LAST`
          : `CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END, t.due_date ASC NULLS LAST`;
        break;
      case 'created_at':
        orderClause = `t.created_at ${sortOrder}`;
        break;
      case 'title':
        orderClause = `t.title ${sortOrder}`;
        break;
      default:
        orderClause = `CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END, t.due_date ASC NULLS LAST, t.created_at DESC`;
    }

    const limit = Math.min(parseInt(filters.limit, 10) || 50, 100);

    const query = `
      SELECT t.*, TO_CHAR(t.due_date, 'YYYY-MM-DD') as due_date, p.name as project_name, p.color as project_color
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE ${whereClause}${cursorClause}
      ORDER BY ${orderClause}
      LIMIT $${paramIndex}
    `;
    values.push(limit);

    const result = await db.query(query, values);

    const countQuery = `SELECT COUNT(*) FROM tasks t WHERE ${whereClause}`;
    const countResult = await db.query(countQuery, filterValues);
    const total = parseInt(countResult.rows[0].count, 10);

    return { tasks: result.rows, total, limit };
  },

  async findById(id, userId) {
    const result = await db.query(
      `SELECT t.*, TO_CHAR(t.due_date, 'YYYY-MM-DD') as due_date, p.name as project_name, p.color as project_color
       FROM tasks t
       LEFT JOIN projects p ON t.project_id = p.id
       WHERE t.id = $1 AND t.user_id = $2`,
      [id, userId]
    );
    return result.rows[0] || null;
  },

  async findToday(userId) {
    const result = await db.query(
      `SELECT t.*, TO_CHAR(t.due_date, 'YYYY-MM-DD') as due_date, p.name as project_name, p.color as project_color
       FROM tasks t
       LEFT JOIN projects p ON t.project_id = p.id
       WHERE t.user_id = $1 AND t.due_date = CURRENT_DATE AND t.status NOT IN ('archived')
       ORDER BY
         CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
         t.due_time ASC NULLS LAST`,
      [userId]
    );
    return result.rows;
  },

  async findUpcoming(userId) {
    const result = await db.query(
      `SELECT t.*, TO_CHAR(t.due_date, 'YYYY-MM-DD') as due_date, p.name as project_name, p.color as project_color
       FROM tasks t
       LEFT JOIN projects p ON t.project_id = p.id
       WHERE t.user_id = $1
         AND t.due_date > CURRENT_DATE
         AND t.due_date <= CURRENT_DATE + INTERVAL '7 days'
         AND t.status NOT IN ('done', 'archived', 'missed')
       ORDER BY t.due_date ASC, t.due_time ASC NULLS LAST`,
      [userId]
    );
    return result.rows;
  },

  async create(userId, taskData) {
    const { title, description, due_date, due_time, priority, status, project_id } = taskData;
    const result = await db.query(
      `INSERT INTO tasks (user_id, title, description, due_date, due_time, priority, status, project_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *, TO_CHAR(due_date, 'YYYY-MM-DD') as due_date`,
      [userId, title, description || null, due_date || null, due_time || null, priority, status, project_id || null]
    );
    return result.rows[0];
  },

  async update(id, userId, updates) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    const allowedFields = ['title', 'description', 'due_date', 'due_time', 'priority', 'status', 'project_id'];
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        fields.push(`${field} = $${paramIndex++}`);
        values.push(updates[field]);
      }
    }

    // Set completed_at when marking done, clear otherwise
    if (updates.status === 'done') {
      fields.push(`completed_at = NOW()`);
    } else if (updates.status && updates.status !== 'done') {
      fields.push(`completed_at = NULL`);
    }

    if (fields.length === 0) return null;

    values.push(id, userId);
    const result = await db.query(
      `UPDATE tasks SET ${fields.join(', ')}
       WHERE id = $${paramIndex++} AND user_id = $${paramIndex}
       RETURNING *, TO_CHAR(due_date, 'YYYY-MM-DD') as due_date`,
      values
    );
    return result.rows[0] || null;
  },

  async delete(id, userId) {
    const result = await db.query(
      'DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );
    return result.rows[0] || null;
  },

  async countByStatus(userId) {
    const result = await db.query(
      `SELECT status, COUNT(*)::int as count
       FROM tasks WHERE user_id = $1 AND status != 'archived'
       GROUP BY status`,
      [userId]
    );
    return result.rows;
  },

  // ============================================
  // Missed task detection — called by scheduler
  // ============================================
  async markMissedTasks() {
    const result = await db.query(
      `UPDATE tasks SET status = 'missed'
       WHERE status IN ('todo', 'in_progress')
         AND due_date IS NOT NULL
         AND (
           (due_time IS NOT NULL AND (due_date + due_time) < NOW())
           OR
           (due_time IS NULL AND due_date < CURRENT_DATE)
         )
       RETURNING id, user_id, title`
    );
    return result.rows;
  },

  // Tasks due within 30 minutes (for "due soon" warnings)
  async getDueSoonTasks() {
    const result = await db.query(
      `SELECT id, user_id, title, TO_CHAR(due_date, 'YYYY-MM-DD') as due_date, due_time
       FROM tasks
       WHERE status IN ('todo', 'in_progress')
         AND due_date = CURRENT_DATE
         AND due_time IS NOT NULL
         AND (due_date + due_time) BETWEEN NOW() AND NOW() + INTERVAL '30 minutes'`
    );
    return result.rows;
  },

  // Archive completed/missed tasks after 24h
  async archiveCompletedTasks() {
    const result = await db.query(
      `UPDATE tasks SET status = 'archived'
       WHERE status = 'done'
         AND completed_at IS NOT NULL
         AND completed_at < NOW() - INTERVAL '24 hours'
       RETURNING id`
    );
    return result.rows.length;
  },

  async archiveMissedTasks() {
    const result = await db.query(
      `UPDATE tasks SET status = 'archived'
       WHERE status = 'missed'
         AND updated_at < NOW() - INTERVAL '24 hours'
       RETURNING id`
    );
    return result.rows.length;
  },

  // Productivity stats for dashboard
  async getProductivityStats(userId) {
    // Tasks completed today
    const todayDone = await db.query(
      `SELECT COUNT(*)::int as count FROM tasks
       WHERE user_id = $1 AND status = 'done' AND completed_at::date = CURRENT_DATE`,
      [userId]
    );
    // Tasks due today (total)
    const todayTotal = await db.query(
      `SELECT COUNT(*)::int as count FROM tasks
       WHERE user_id = $1 AND due_date = CURRENT_DATE AND status != 'archived'`,
      [userId]
    );
    // Most productive day this week
    const mostProductive = await db.query(
      `SELECT completed_at::date as day, COUNT(*)::int as count
       FROM tasks
       WHERE user_id = $1
         AND status = 'done'
         AND completed_at >= CURRENT_DATE - INTERVAL '7 days'
       GROUP BY completed_at::date
       ORDER BY count DESC
       LIMIT 1`,
      [userId]
    );
    return {
      completed_today: todayDone.rows[0]?.count || 0,
      total_due_today: todayTotal.rows[0]?.count || 0,
      most_productive_day: mostProductive.rows[0] || null,
    };
  },
};

module.exports = taskModel;

const db = require('../config/db');

const habitModel = {
  async findAll(userId) {
    const result = await db.query(
      `SELECT h.*,
        CASE WHEN hl.id IS NOT NULL THEN true ELSE false END as completed_today
       FROM habits h
       LEFT JOIN habit_logs hl ON hl.habit_id = h.id AND hl.log_date = CURRENT_DATE
       WHERE h.user_id = $1
       ORDER BY h.created_at ASC`,
      [userId]
    );
    return result.rows;
  },

  async findById(id, userId) {
    const result = await db.query(
      `SELECT h.*,
        CASE WHEN hl.id IS NOT NULL THEN true ELSE false END as completed_today
       FROM habits h
       LEFT JOIN habit_logs hl ON hl.habit_id = h.id AND hl.log_date = CURRENT_DATE
       WHERE h.id = $1 AND h.user_id = $2`,
      [id, userId]
    );
    return result.rows[0] || null;
  },

  async create(userId, habitData) {
    const { name, color, frequency, frequency_days } = habitData;
    const result = await db.query(
      `INSERT INTO habits (user_id, name, color, frequency, frequency_days)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, name, color, frequency || 'daily', frequency_days || null]
    );
    return result.rows[0];
  },

  async update(id, userId, updates) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    const allowedFields = ['name', 'color', 'frequency', 'frequency_days'];
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        fields.push(`${field} = $${paramIndex++}`);
        values.push(updates[field]);
      }
    }

    if (fields.length === 0) return null;

    values.push(id, userId);
    const result = await db.query(
      `UPDATE habits SET ${fields.join(', ')}
       WHERE id = $${paramIndex++} AND user_id = $${paramIndex}
       RETURNING *`,
      values
    );
    return result.rows[0] || null;
  },

  async delete(id, userId) {
    const result = await db.query(
      'DELETE FROM habits WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );
    return result.rows[0] || null;
  },

  // --- Habit Logs ---

  async toggleLog(habitId, userId, note = null) {
    const existing = await db.query(
      'SELECT id FROM habit_logs WHERE habit_id = $1 AND log_date = CURRENT_DATE',
      [habitId]
    );

    if (existing.rows.length > 0) {
      await db.query('DELETE FROM habit_logs WHERE habit_id = $1 AND log_date = CURRENT_DATE', [habitId]);
      await this._recalculateStreak(habitId);
      return { completed: false };
    } else {
      await db.query(
        'INSERT INTO habit_logs (habit_id, user_id, log_date, note) VALUES ($1, $2, CURRENT_DATE, $3)',
        [habitId, userId, note]
      );
      await this._recalculateStreak(habitId);
      return { completed: true };
    }
  },

  async getLogs(habitId, userId, days = 30) {
    const result = await db.query(
      `SELECT log_date, completed, note FROM habit_logs
       WHERE habit_id = $1 AND user_id = $2
         AND log_date >= CURRENT_DATE - $3::int
       ORDER BY log_date DESC`,
      [habitId, userId, days]
    );
    return result.rows;
  },

  // 30-day completion history for calendar dots
  async getCompletionHistory(habitId, userId) {
    const result = await db.query(
      `SELECT log_date, completed, note FROM habit_logs
       WHERE habit_id = $1 AND user_id = $2
         AND log_date >= CURRENT_DATE - 30
       ORDER BY log_date ASC`,
      [habitId, userId]
    );
    return result.rows;
  },

  // Weekly report: % of habits completed this week
  async getWeeklyReport(userId) {
    const result = await db.query(
      `SELECT
        h.id, h.name, h.color, h.frequency, h.frequency_days,
        COUNT(hl.id)::int as completed_days,
        CASE h.frequency
          WHEN 'daily' THEN 7
          WHEN 'weekly' THEN 1
          ELSE COALESCE(array_length(string_to_array(h.frequency_days, ','), 1), 7)
        END as expected_days
       FROM habits h
       LEFT JOIN habit_logs hl ON hl.habit_id = h.id
         AND hl.log_date >= CURRENT_DATE - INTERVAL '7 days'
         AND hl.log_date <= CURRENT_DATE
         AND hl.completed = true
       WHERE h.user_id = $1
       GROUP BY h.id
       ORDER BY h.created_at ASC`,
      [userId]
    );
    return result.rows;
  },

  // Top streaks for dashboard
  async getTopStreaks(userId, limit = 3) {
    const result = await db.query(
      `SELECT id, name, color, current_streak, longest_streak
       FROM habits
       WHERE user_id = $1 AND current_streak > 0
       ORDER BY current_streak DESC
       LIMIT $2`,
      [userId, limit]
    );
    return result.rows;
  },

  async _recalculateStreak(habitId) {
    const result = await db.query(
      `WITH dates AS (
        SELECT log_date,
               log_date - (ROW_NUMBER() OVER (ORDER BY log_date DESC))::int AS grp
        FROM habit_logs
        WHERE habit_id = $1 AND completed = true
        ORDER BY log_date DESC
      )
      SELECT COUNT(*) as streak
      FROM dates
      WHERE grp = (SELECT grp FROM dates WHERE log_date = CURRENT_DATE LIMIT 1)`,
      [habitId]
    );

    const currentStreak = result.rows[0]?.streak ? parseInt(result.rows[0].streak, 10) : 0;

    await db.query(
      `UPDATE habits
       SET current_streak = $1,
           longest_streak = GREATEST(longest_streak, $1)
       WHERE id = $2`,
      [currentStreak, habitId]
    );

    return currentStreak;
  },
};

module.exports = habitModel;

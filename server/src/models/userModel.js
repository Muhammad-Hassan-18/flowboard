const db = require('../config/db');

const userModel = {
  async findByEmail(email) {
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0] || null;
  },

  async findById(id) {
    const result = await db.query(
      'SELECT id, name, username, email, theme, is_guest, guest_expires_at, created_at, updated_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  },

  async findByUsername(username) {
    const result = await db.query(
      'SELECT id, name, username, email, password_hash, created_at FROM users WHERE LOWER(username) = LOWER($1) AND is_guest = false',
      [username]
    );
    return result.rows[0] || null;
  },

  async checkUsernameAvailable(username) {
    const result = await db.query(
      'SELECT 1 FROM users WHERE LOWER(username) = LOWER($1)',
      [username]
    );
    return result.rows.length === 0;
  },

  async searchUsers(query, limit = 20) {
    const searchPattern = `%${query}%`;
    const result = await db.query(
      `SELECT id, name, username, created_at FROM users
       WHERE is_guest = false
         AND (LOWER(username) LIKE LOWER($1) OR LOWER(name) LIKE LOWER($1))
       ORDER BY
         CASE WHEN LOWER(username) = LOWER($2) THEN 0
              WHEN LOWER(username) LIKE LOWER($2 || '%') THEN 1
              ELSE 2 END,
         name ASC
       LIMIT $3`,
      [searchPattern, query, limit]
    );
    return result.rows;
  },

  async create({ name, username, email, passwordHash }) {
    const result = await db.query(
      `INSERT INTO users (name, username, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, username, email, theme, is_guest, created_at`,
      [name, username, email, passwordHash]
    );
    return result.rows[0];
  },

  // --- Profile Management ---

  async updateProfile(id, updates) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    const allowedFields = ['name', 'username', 'theme'];
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        fields.push(`${field} = $${paramIndex++}`);
        values.push(updates[field]);
      }
    }

    if (fields.length === 0) return null;

    values.push(id);
    const result = await db.query(
      `UPDATE users SET ${fields.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING id, name, username, email, theme, is_guest, created_at, updated_at`,
      values
    );
    return result.rows[0] || null;
  },

  async getPasswordHash(id) {
    const result = await db.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0]?.password_hash || null;
  },

  async updatePassword(id, newPasswordHash) {
    await db.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [newPasswordHash, id]
    );
  },

  async deleteAccount(id) {
    // CASCADE will clean up all related data (tasks, projects, habits, tokens)
    const result = await db.query(
      'DELETE FROM users WHERE id = $1 RETURNING id',
      [id]
    );
    return result.rows[0] || null;
  },

  // --- Guest Users ---

  async createGuest() {
    const guestId = require('crypto').randomUUID();
    const guestEmail = `guest_${guestId.slice(0, 8)}@flowboard.guest`;
    const guestUsername = `guest_${guestId.slice(0, 8)}`;
    const guestName = 'Guest User';
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const result = await db.query(
      `INSERT INTO users (name, username, email, password_hash, is_guest, guest_expires_at)
       VALUES ($1, $2, $3, $4, true, $5)
       RETURNING id, name, username, email, is_guest, guest_expires_at, created_at`,
      [guestName, guestUsername, guestEmail, 'GUEST_NO_PASSWORD', expiresAt]
    );
    return result.rows[0];
  },

  async convertGuestToUser(guestId, { name, username, email, passwordHash }) {
    const result = await db.query(
      `UPDATE users
       SET name = $1, username = $2, email = $3, password_hash = $4, is_guest = false, guest_expires_at = NULL
       WHERE id = $5 AND is_guest = true
       RETURNING id, name, username, email, theme, is_guest, created_at`,
      [name, username, email, passwordHash, guestId]
    );
    return result.rows[0] || null;
  },

  async cleanupExpiredGuests() {
    const result = await db.query(
      `DELETE FROM users WHERE is_guest = true AND guest_expires_at < NOW() RETURNING id`
    );
    return result.rows.length;
  },

  // --- Refresh Tokens / Sessions ---

  async saveRefreshToken(userId, token, expiresAt) {
    const result = await db.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3) RETURNING id`,
      [userId, token, expiresAt]
    );
    return result.rows[0];
  },

  async findSessionById(sessionId) {
    const result = await db.query(
      'SELECT id FROM refresh_tokens WHERE id = $1',
      [sessionId]
    );
    return result.rows[0] || null;
  },

  async findRefreshToken(token) {
    const result = await db.query(
      'SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()',
      [token]
    );
    return result.rows[0] || null;
  },

  async deleteRefreshToken(token) {
    await db.query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
  },

  async deleteAllRefreshTokens(userId) {
    await db.query('DELETE FROM refresh_tokens WHERE user_id = $1', [userId]);
  },

  async getSessions(userId) {
    const result = await db.query(
      `SELECT id, created_at, expires_at FROM refresh_tokens
       WHERE user_id = $1 AND expires_at > NOW()
       ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows;
  },

  async revokeSession(sessionId, userId) {
    const result = await db.query(
      'DELETE FROM refresh_tokens WHERE id = $1 AND user_id = $2 RETURNING id',
      [sessionId, userId]
    );
    return result.rows[0] || null;
  },
};

module.exports = userModel;

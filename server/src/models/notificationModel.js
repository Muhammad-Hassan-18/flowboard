const db = require('../config/db');

const notificationModel = {
  async saveSubscription(userId, subscription) {
    // Delete existing subscription for this user (one sub per user)
    await db.query('DELETE FROM push_subscriptions WHERE user_id = $1', [userId]);

    const result = await db.query(
      `INSERT INTO push_subscriptions (user_id, subscription)
       VALUES ($1, $2)
       RETURNING *`,
      [userId, JSON.stringify(subscription)]
    );
    return result.rows[0];
  },

  async deleteSubscription(userId) {
    await db.query('DELETE FROM push_subscriptions WHERE user_id = $1', [userId]);
  },

  async getSubscription(userId) {
    const result = await db.query(
      'SELECT * FROM push_subscriptions WHERE user_id = $1',
      [userId]
    );
    return result.rows[0] || null;
  },

  async getAllSubscriptions() {
    const result = await db.query('SELECT * FROM push_subscriptions');
    return result.rows;
  },

  async getDueTasksForNotification() {
    // Get tasks due within the next 30 minutes that are not done
    const result = await db.query(
      `SELECT t.*, u.name as user_name, ps.subscription
       FROM tasks t
       JOIN users u ON t.user_id = u.id
       JOIN push_subscriptions ps ON t.user_id = ps.user_id
       WHERE t.due_date = CURRENT_DATE
         AND t.due_time IS NOT NULL
         AND t.status != 'done'
         AND t.due_time BETWEEN CURRENT_TIME AND CURRENT_TIME + INTERVAL '30 minutes'`
    );
    return result.rows;
  },
};

module.exports = notificationModel;

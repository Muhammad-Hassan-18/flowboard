const app = require('./src/app');
const env = require('./src/config/env');
const { pool } = require('./src/config/db');
const notificationService = require('./src/services/notificationService');
const authService = require('./src/services/authService');
const taskModel = require('./src/models/taskModel');

const PORT = env.port;

// Test database connection, then start server
pool
  .query('SELECT NOW()')
  .then(() => {
    console.log('✅ PostgreSQL connected');

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 FlowBoard API running on http://localhost:${PORT}`);
      console.log(`📋 Environment: ${env.nodeEnv}`);
    });

    // ============================================
    // MINUTELY — Missed task detection
    // ============================================
    setInterval(async () => {
      try {
        const missed = await taskModel.markMissedTasks();
        if (missed.length > 0) {
          console.log(`⚠️ Marked ${missed.length} task(s) as missed`);
          // Send push notifications for missed tasks
          for (const task of missed) {
            try {
              await notificationService.sendNotification(task.user_id, {
                title: 'Task Missed',
                body: `You missed: ${task.title}`,
                tag: `missed-${task.id}`,
              });
            } catch (e) { /* notification failure is non-fatal */ }
          }
        }
      } catch (err) {
        console.error('Missed task check error:', err.message);
      }
    }, 60 * 1000); // Every minute

    // ============================================
    // EVERY 5 MIN — Due-soon warnings + push notifications
    // ============================================
    setInterval(async () => {
      try {
        await notificationService.checkAndNotifyDueTasks();
      } catch (err) {
        console.error('Due task notification error:', err.message);
      }
    }, 5 * 60 * 1000);

    // ============================================
    // HOURLY — Cleanup & archival
    // ============================================
    setInterval(async () => {
      try {
        // Clean up expired guest accounts
        await authService.cleanupExpiredGuests();

        // Archive completed tasks (done > 24h)
        const archived = await taskModel.archiveCompletedTasks();
        if (archived > 0) console.log(`📦 Archived ${archived} completed task(s)`);

        // Archive missed tasks (missed > 24h)
        const archivedMissed = await taskModel.archiveMissedTasks();
        if (archivedMissed > 0) console.log(`📦 Archived ${archivedMissed} missed task(s)`);
      } catch (err) {
        console.error('Hourly cleanup error:', err.message);
      }
    }, 60 * 60 * 1000);

    // Graceful shutdown
    const shutdown = async () => {
      console.log('\n🛑 Shutting down gracefully...');
      server.close(async () => {
        await pool.end();
        console.log('✅ Server closed');
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  })
  .catch((err) => {
    console.error('❌ Failed to connect to PostgreSQL:', err.message);
    console.log('💡 Make sure PostgreSQL is running and DATABASE_URL in .env is correct');
    process.exit(1);
  });

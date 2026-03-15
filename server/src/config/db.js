const { Pool } = require('pg');
const env = require('./env');

const pool = new Pool({
  connectionString: env.databaseUrl,
  // Connection pool sizing
  max: 20,                            // Max concurrent connections
  min: 2,                             // Keep minimum idle connections warm
  idleTimeoutMillis: 30000,           // Close idle connections after 30s
  connectionTimeoutMillis: 5000,      // Fail fast if can't connect in 5s
  // Statement and transaction timeouts
  statement_timeout: 30000,           // Kill queries running >30s
  idle_in_transaction_session_timeout: 60000, // Kill idle-in-transaction after 60s
  // Keep-alive for long-lived connections
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle database client', err);
  process.exit(-1);
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
  pool,
};

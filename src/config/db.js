const { Pool } = require('pg');

// A single shared connection pool for the whole app. DATABASE_URL is
// the one thing every host (Render, Railway, Fly, a plain VPS, local
// Postgres) provides in the same standard format, which is why
// everything here reads from it instead of separate host/port/user
// env vars.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  // Idle client errors shouldn't crash the whole server.
  console.error('Unexpected error on idle Postgres client', err);
});

module.exports = pool;

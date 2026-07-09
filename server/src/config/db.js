const { Pool } = require('pg');
const { AsyncLocalStorage } = require('async_hooks');
require('dotenv').config();

// Holds the active transaction client (if any) so that run()/get()/all()
// calls made *inside* a transaction() callback are routed to the same
// Postgres connection instead of a random one from the pool.
const txnStorage = new AsyncLocalStorage();

const pool = new Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.PGHOST || 'localhost',
        port: process.env.PGPORT ? Number(process.env.PGPORT) : 5432,
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || 'postgres',
        database: process.env.PGDATABASE || 'event_booking',
      }
);

pool.on('error', (err) => {
  // eslint-disable-next-line no-console
  console.error('Unexpected error on idle Postgres client', err);
});

/**
 * The rest of the codebase (models/controllers) writes plain SQLite-style
 * queries using `?` placeholders, e.g. 'SELECT * FROM users WHERE id = ?'.
 * Postgres expects positional `$1, $2, ...` placeholders instead, so we
 * translate here — this keeps every model file unchanged.
 */
function toPgQuery(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

function currentClient() {
  return txnStorage.getStore() || pool;
}

/**
 * Runs an INSERT/UPDATE/DELETE. For INSERTs, add `RETURNING id` to the SQL
 * (this replaces SQLite's automatic `lastID`) so `result.id` keeps working.
 */
async function run(sql, params = []) {
  const client = currentClient();
  const result = await client.query(toPgQuery(sql), params);
  return {
    id: result.rows[0] ? result.rows[0].id : undefined,
    changes: result.rowCount,
  };
}

async function get(sql, params = []) {
  const client = currentClient();
  const result = await client.query(toPgQuery(sql), params);
  return result.rows[0];
}

async function all(sql, params = []) {
  const client = currentClient();
  const result = await client.query(toPgQuery(sql), params);
  return result.rows;
}

/**
 * Checks out a single connection for the duration of `work`, wraps it in
 * BEGIN/COMMIT/ROLLBACK, and makes run()/get()/all() calls made inside
 * `work` transparently use that same connection via AsyncLocalStorage.
 */
async function transaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await txnStorage.run(client, work);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, run, get, all, transaction };

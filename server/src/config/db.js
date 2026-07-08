const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const DB_PATH = process.env.DB_PATH || './database/event_booking.sqlite';
const resolvedPath = path.resolve(__dirname, '../../', DB_PATH);

// Make sure the database directory exists before sqlite tries to open a file in it.
fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

const db = new sqlite3.Database(resolvedPath);
db.run('PRAGMA foreign_keys = ON');

/**
 * Promisified helpers around the callback-based sqlite3 API so the
 * rest of the codebase (models/controllers) can use async/await.
 */
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function callback(err) {
      if (err) return reject(err);
      // `this` is bound by sqlite3 to the statement result
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

/**
 * Very small transaction helper. `work` receives no arguments and
 * should perform its run()/get()/all() calls sequentially (they all
 * share the single sqlite3 connection, so statements are serialized).
 * If `work` throws, we roll back; otherwise we commit.
 */
async function transaction(work) {
  await run('BEGIN IMMEDIATE TRANSACTION');
  try {
    const result = await work();
    await run('COMMIT');
    return result;
  } catch (err) {
    await run('ROLLBACK').catch(() => {});
    throw err;
  }
}

module.exports = { db, run, get, all, transaction, resolvedPath };

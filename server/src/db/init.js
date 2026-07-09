/**
 * Initializes the database by executing schema.sql against the
 * configured PostgreSQL database. Safe to run multiple times (all
 * statements use IF NOT EXISTS).
 *
 * Usage: npm run db:init
 */
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

const schemaPath = path.join(__dirname, 'schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf8');

async function init() {
  console.log('Applying schema to PostgreSQL database...');
  await pool.query(schemaSql);
  console.log('Database schema applied successfully.');
}

init()
  .catch((err) => {
    console.error('Failed to apply schema:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

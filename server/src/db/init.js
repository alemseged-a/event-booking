/**
 * Initializes the database by executing schema.sql against the
 * configured SQLite file. Safe to run multiple times (all statements
 * use IF NOT EXISTS).
 *
 * Usage: npm run db:init
 */
const fs = require('fs');
const path = require('path');
const { db, resolvedPath } = require('../config/db');

const schemaPath = path.join(__dirname, 'schema.sql');
const schemaSql = fs.readFileSync(schemaPath, 'utf8');

console.log(`Applying schema to database at: ${resolvedPath}`);

db.exec(schemaSql, (err) => {
  if (err) {
    console.error('Failed to apply schema:', err.message);
    process.exit(1);
  }
  console.log('Database schema applied successfully.');
  db.close();
});

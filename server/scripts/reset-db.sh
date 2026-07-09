#!/usr/bin/env bash
# Drops all app tables and rebuilds them from schema.sql + seed data.
# Handy during development when you want a clean slate.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "Dropping existing tables (if present)..."
node -e "
require('dotenv').config();
const { pool } = require('./src/config/db');
(async () => {
  await pool.query('DROP TABLE IF EXISTS bookings, refresh_tokens, events, venues, categories, users CASCADE;');
  await pool.end();
  console.log('Tables dropped.');
})();
"

echo "Re-applying schema..."
npm run db:init

echo "Re-seeding demo data..."
npm run db:seed

echo "Database reset complete."

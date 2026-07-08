#!/usr/bin/env bash
# Wipes the local SQLite file and rebuilds it from schema.sql + seed data.
# Handy during development when you want a clean slate.
set -euo pipefail

cd "$(dirname "$0")/.."

DB_FILE="${DB_PATH:-./database/event_booking.sqlite}"

echo "Removing $DB_FILE (if present)..."
rm -f "$DB_FILE"

echo "Re-applying schema..."
npm run db:init

echo "Re-seeding demo data..."
npm run db:seed

echo "Database reset complete."

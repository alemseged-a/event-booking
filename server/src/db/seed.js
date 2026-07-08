/**
 * Seeds the database with a default admin account plus some demo
 * categories, venues and events so the app is immediately usable /
 * demoable after `npm run db:init && npm run db:seed`.
 *
 * Usage: npm run db:seed
 */
require('dotenv').config();
const { run, get, all } = require('../config/db');
const { hashPassword } = require('../utils/hash');

async function seed() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin123!';

  const existingAdmin = await get('SELECT id FROM users WHERE email = ?', [adminEmail]);
  let adminId;
  if (existingAdmin) {
    adminId = existingAdmin.id;
    console.log(`Admin account already exists (${adminEmail}), skipping creation.`);
  } else {
    const passwordHash = await hashPassword(adminPassword);
    const result = await run(
      `INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, 'admin')`,
      ['System Admin', adminEmail, passwordHash]
    );
    adminId = result.id;
    console.log(`Created admin account: ${adminEmail} / ${adminPassword}`);
  }

  const categories = ['Music', 'Technology', 'Sports', 'Arts & Theatre', 'Business'];
  const categoryIds = {};
  for (const name of categories) {
    const existing = await get('SELECT id FROM categories WHERE name = ?', [name]);
    if (existing) {
      categoryIds[name] = existing.id;
    } else {
      const result = await run('INSERT INTO categories (name) VALUES (?)', [name]);
      categoryIds[name] = result.id;
    }
  }

  const venues = [
    { name: 'Addis Grand Hall', address: 'Bole Road', city: 'Addis Ababa', capacity: 500 },
    { name: 'Millennium Arena', address: 'Millennium Ave', city: 'Addis Ababa', capacity: 1200 },
    { name: 'Skylight Convention Center', address: 'Kazanchis', city: 'Addis Ababa', capacity: 300 },
  ];
  const venueIds = [];
  for (const v of venues) {
    const existing = await get('SELECT id FROM venues WHERE name = ?', [v.name]);
    if (existing) {
      venueIds.push(existing.id);
    } else {
      const result = await run(
        'INSERT INTO venues (name, address, city, capacity) VALUES (?, ?, ?, ?)',
        [v.name, v.address, v.city, v.capacity]
      );
      venueIds.push(result.id);
    }
  }

  const existingEvents = await all('SELECT id FROM events');
  if (existingEvents.length === 0) {
    const demoEvents = [
      {
        title: 'Addis Jazz Night',
        description: 'An evening of live jazz featuring local and regional artists.',
        category: 'Music',
        venue: venueIds[0],
        start_time: '2026-08-15 19:00:00',
        end_time: '2026-08-15 22:00:00',
        price: 15.0,
        total_seats: 200,
      },
      {
        title: 'Ethiopia Tech Summit',
        description: 'A one-day conference on software, startups, and innovation.',
        category: 'Technology',
        venue: venueIds[2],
        start_time: '2026-09-05 09:00:00',
        end_time: '2026-09-05 17:00:00',
        price: 40.0,
        total_seats: 250,
      },
      {
        title: 'City Marathon Finals',
        description: 'Watch the final stretch of the annual city marathon live.',
        category: 'Sports',
        venue: venueIds[1],
        start_time: '2026-08-30 07:00:00',
        end_time: '2026-08-30 12:00:00',
        price: 5.0,
        total_seats: 800,
      },
    ];

    for (const e of demoEvents) {
      await run(
        `INSERT INTO events
          (title, description, category_id, venue_id, organizer_id, start_time, end_time, price, total_seats, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
        [
          e.title,
          e.description,
          categoryIds[e.category],
          e.venue,
          adminId,
          e.start_time,
          e.end_time,
          e.price,
          e.total_seats,
        ]
      );
    }
    console.log(`Seeded ${demoEvents.length} demo events.`);
  } else {
    console.log('Events already exist, skipping demo event seeding.');
  }

  console.log('Seeding complete.');
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  })
  .finally(() => {
    // give sqlite a moment to flush, then exit
    setTimeout(() => process.exit(), 200);
  });

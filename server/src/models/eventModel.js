const { run, get, all } = require('../config/db');

const EVENT_SELECT = `
  SELECT
    e.id, e.title, e.description, e.start_time, e.end_time, e.price,
    e.total_seats, e.seats_booked, (e.total_seats - e.seats_booked) AS seats_available,
    e.status, e.created_at,
    c.id AS category_id, c.name AS category_name,
    v.id AS venue_id, v.name AS venue_name, v.city AS venue_city, v.address AS venue_address,
    u.id AS organizer_id, u.full_name AS organizer_name
  FROM events e
  LEFT JOIN categories c ON c.id = e.category_id
  LEFT JOIN venues v ON v.id = e.venue_id
  LEFT JOIN users u ON u.id = e.organizer_id
`;

/**
 * List events with optional filters. Regular users only ever see
 * `published` events unless `includeAll` is passed (admin views).
 */
async function findAll({ category, city, search, upcomingOnly, includeAll = false } = {}) {
  const clauses = [];
  const params = [];

  if (!includeAll) {
    clauses.push('e.status = ?');
    params.push('published');
  }
  if (category) {
    clauses.push('c.name = ?');
    params.push(category);
  }
  if (city) {
    clauses.push('v.city = ?');
    params.push(city);
  }
  if (search) {
    clauses.push('(e.title LIKE ? OR e.description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (upcomingOnly) {
    clauses.push('e.start_time >= NOW()');
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return all(`${EVENT_SELECT} ${where} ORDER BY e.start_time ASC`, params);
}

function findById(id) {
  return get(`${EVENT_SELECT} WHERE e.id = ?`, [id]);
}

async function create({ title, description, categoryId, venueId, organizerId, startTime, endTime, price, totalSeats, status }) {
  const result = await run(
    `INSERT INTO events
      (title, description, category_id, venue_id, organizer_id, start_time, end_time, price, total_seats, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [title, description || null, categoryId || null, venueId || null, organizerId, startTime, endTime || null, price, totalSeats, status || 'published']
  );
  return findById(result.id);
}

async function update(id, fields) {
  const allowed = ['title', 'description', 'category_id', 'venue_id', 'start_time', 'end_time', 'price', 'total_seats', 'status'];
  const keys = Object.keys(fields).filter((k) => allowed.includes(k));
  if (keys.length === 0) return findById(id);

  const setClause = keys.map((k) => `${k} = ?`).join(', ');
  const params = keys.map((k) => fields[k]);
  params.push(id);

  await run(`UPDATE events SET ${setClause} WHERE id = ?`, params);
  return findById(id);
}

function remove(id) {
  // Soft delete: mark cancelled rather than hard-deleting, so existing
  // bookings retain a valid, meaningful reference.
  return run(`UPDATE events SET status = 'cancelled' WHERE id = ?`, [id]);
}

/** Atomically bumps seats_booked. Relies on the CHECK constraint (seats_booked <= total_seats)
 *  as a last line of defense; the primary guard is the availability check in the controller. */
function incrementSeatsBooked(id, seats) {
  return run('UPDATE events SET seats_booked = seats_booked + ? WHERE id = ?', [seats, id]);
}

function decrementSeatsBooked(id, seats) {
  return run('UPDATE events SET seats_booked = MAX(seats_booked - ?, 0) WHERE id = ?', [seats, id]);
}

module.exports = { findAll, findById, create, update, remove, incrementSeatsBooked, decrementSeatsBooked };

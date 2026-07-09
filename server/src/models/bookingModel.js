const { run, get, all, transaction } = require('../config/db');

const BOOKING_SELECT = `
  SELECT
    b.id, b.booking_reference, b.seats_booked, b.total_price, b.status, b.created_at,
    b.user_id, u.full_name AS user_name, u.email AS user_email,
    e.id AS event_id, e.title AS event_title, e.start_time, e.end_time, e.price AS event_price
  FROM bookings b
  JOIN users u ON u.id = b.user_id
  JOIN events e ON e.id = b.event_id
`;

function generateReference() {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `BK-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

/**
 * Creates a booking inside a transaction: re-reads the event, checks
 * seat availability and status, inserts the booking row, and bumps
 * events.seats_booked — all-or-nothing.
 */
function create({ userId, eventId, seatsRequested }) {
  return transaction(async () => {
    const event = await get('SELECT * FROM events WHERE id = ?', [eventId]);
    if (!event) {
      const err = new Error('Event not found.');
      err.status = 404;
      throw err;
    }
    if (event.status !== 'published') {
      const err = new Error('This event is not open for booking.');
      err.status = 400;
      throw err;
    }
    const seatsAvailable = event.total_seats - event.seats_booked;
    if (seatsRequested > seatsAvailable) {
      const err = new Error(`Only ${seatsAvailable} seat(s) left for this event.`);
      err.status = 409;
      throw err;
    }

    const totalPrice = Number(event.price) * seatsRequested;
    const reference = generateReference();

    const result = await run(
      `INSERT INTO bookings (booking_reference, user_id, event_id, seats_booked, total_price, status)
       VALUES (?, ?, ?, ?, ?, 'confirmed') RETURNING id`,
      [reference, userId, eventId, seatsRequested, totalPrice]
    );

    await run('UPDATE events SET seats_booked = seats_booked + ? WHERE id = ?', [seatsRequested, eventId]);

    return get(`${BOOKING_SELECT} WHERE b.id = ?`, [result.id]);
  });
}

function findByUser(userId) {
  return all(`${BOOKING_SELECT} WHERE b.user_id = ? ORDER BY b.created_at DESC`, [userId]);
}

function findById(id) {
  return get(`${BOOKING_SELECT} WHERE b.id = ?`, [id]);
}

function findAll() {
  return all(`${BOOKING_SELECT} ORDER BY b.created_at DESC`);
}

/** Cancels a booking and releases its seats back to the event, transactionally. */
function cancel(id) {
  return transaction(async () => {
    const booking = await get('SELECT * FROM bookings WHERE id = ?', [id]);
    if (!booking) {
      const err = new Error('Booking not found.');
      err.status = 404;
      throw err;
    }
    if (booking.status === 'cancelled') {
      const err = new Error('Booking is already cancelled.');
      err.status = 400;
      throw err;
    }

    await run(`UPDATE bookings SET status = 'cancelled' WHERE id = ?`, [id]);
    await run('UPDATE events SET seats_booked = MAX(seats_booked - ?, 0) WHERE id = ?', [
      booking.seats_booked,
      booking.event_id,
    ]);

    return get(`${BOOKING_SELECT} WHERE b.id = ?`, [id]);
  });
}

module.exports = { create, findByUser, findById, findAll, cancel };

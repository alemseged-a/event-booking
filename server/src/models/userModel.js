const { run, get } = require('../config/db');

const PUBLIC_COLUMNS = 'id, full_name, email, role, created_at';

async function createUser({ fullName, email, passwordHash, role = 'user' }) {
  const result = await run(
    `INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?) RETURNING id`,
    [fullName, email, passwordHash, role]
  );
  return findById(result.id);
}

function findByEmail(email) {
  return get('SELECT * FROM users WHERE email = ?', [email]);
}

function findById(id) {
  return get(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`, [id]);
}

function findByIdWithPassword(id) {
  return get('SELECT * FROM users WHERE id = ?', [id]);
}

module.exports = { createUser, findByEmail, findById, findByIdWithPassword };

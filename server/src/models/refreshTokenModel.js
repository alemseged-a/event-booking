const { run, get } = require('../config/db');

function store(userId, token, expiresAt) {
  return run(
    `INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES (?, ?, ?) RETURNING id`,
    [userId, token, expiresAt.toISOString()]
  );
}

function findByToken(token) {
  return get('SELECT * FROM refresh_tokens WHERE token = ?', [token]);
}

function deleteByToken(token) {
  return run('DELETE FROM refresh_tokens WHERE token = ?', [token]);
}

function deleteAllForUser(userId) {
  return run('DELETE FROM refresh_tokens WHERE user_id = ?', [userId]);
}

module.exports = { store, findByToken, deleteByToken, deleteAllForUser };

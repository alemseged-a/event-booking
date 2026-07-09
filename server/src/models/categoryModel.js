const { run, all, get } = require('../config/db');

function findAll() {
  return all('SELECT * FROM categories ORDER BY name ASC');
}

async function create(name) {
  const result = await run('INSERT INTO categories (name) VALUES (?) RETURNING id', [name]);
  return get('SELECT * FROM categories WHERE id = ?', [result.id]);
}

module.exports = { findAll, create };

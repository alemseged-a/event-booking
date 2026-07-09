const { run, all, get } = require('../config/db');

function findAll() {
  return all('SELECT * FROM venues ORDER BY name ASC');
}

async function create({ name, address, city, capacity }) {
  const result = await run(
    'INSERT INTO venues (name, address, city, capacity) VALUES (?, ?, ?, ?) RETURNING id',
    [name, address || null, city || null, capacity]
  );
  return get('SELECT * FROM venues WHERE id = ?', [result.id]);
}

module.exports = { findAll, create };

require('dotenv').config();
const app = require('./app');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  logger.info(`Event Booking API listening on http://localhost:${PORT}`);
  // eslint-disable-next-line no-console
  console.log(`\nServer running: http://localhost:${PORT}`);
  console.log(`API health check: http://localhost:${PORT}/api/health\n`);
});

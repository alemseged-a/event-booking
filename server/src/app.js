const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const logger = require('./utils/logger');
const { generalLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const catalogRoutes = require('./routes/catalogRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();

// --- Core middleware -------------------------------------------------
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || true,
    credentials: true,
  })
);
app.use(express.json());
app.use(morgan('combined', { stream: logger.stream }));
app.use(generalLimiter);

// --- API routes --------------------------------------------------------
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api', catalogRoutes); // /api/categories, /api/venues
app.use('/api/users', userRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// --- Serve the vanilla-JS frontend ------------------------------------
// The client is a static, framework-free app that talks to the API above
// purely via fetch() — it is not server-rendered, so this does not make
// the project an "EJS-only" project. Serving it from the same Express
// instance is just a convenience for local development.
const clientDir = path.join(__dirname, '../../client');
app.use(express.static(clientDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDir, 'index.html'));
});

// --- 404 + error handling ----------------------------------------------
app.use('/api', notFound);
app.use(errorHandler);

module.exports = app;

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const userRoutes = require('./routes/userRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, '');

const isOriginAllowed = (origin, allowedOrigins) => {
  if (!origin) return true; // Allow curl, server-to-server, and health checks

  const normalized = normalizeOrigin(origin);

  if (allowedOrigins.includes('*') || allowedOrigins.includes(normalized)) {
    return true;
  }

  // Support wildcard patterns in CLIENT_URL such as https://*.vercel.app
  const matchesWildcard = allowedOrigins.some((pattern) => {
    if (!pattern.includes('*')) return false;
    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp(`^${escaped}$`, 'i').test(normalized);
  });
  if (matchesWildcard) return true;

  // Allow Vercel deployment and preview domains (*.vercel.app) over HTTPS
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) {
    return true;
  }

  // Allow local development servers
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) {
    return true;
  }

  return false;
};

const createApp = () => {
  const app = express();

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  const corsOptions = {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin, allowedOrigins)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      service: 'TaskFlow API',
      status: 'running',
      health: '/api/health',
      apiBase: '/api',
    });
  });

  app.get('/api', (req, res) => {
    res.status(200).json({
      success: true,
      service: 'TaskFlow API',
      status: 'running',
      endpoints: {
        health: '/api/health',
        auth: '/api/auth',
        tasks: '/api/tasks',
        users: '/api/users',
        dashboard: '/api/dashboard',
      },
    });
  });

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      success: true,
      service: 'TaskFlow API',
      status: 'healthy',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

module.exports = createApp;

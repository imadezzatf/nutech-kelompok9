'use strict';

const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const { getConfig } = require('./config/env');
const { createLogger } = require('./config/logger');
const { createMetricsRegistry } = require('./metrics/prometheus');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const {
  requestContextMiddleware,
  createRateLimiter,
  requireAuth,
  requireAdmin,
} = require('./middleware/security');
const { createAuthService } = require('./services/authService');
const { createProductService } = require('./services/productService');
const { createOrderService } = require('./services/orderService');
const { createHealthRouter } = require('./routes/health');
const { createAuthRouter } = require('./routes/auth');
const { createProductRouter } = require('./routes/products');
const { createOrderRouter } = require('./routes/orders');

function resolvePublicDir() {
  const localDistPublic = path.join(__dirname, 'public');
  const rootPublic = path.resolve(__dirname, '..', 'public');
  const fs = require('node:fs');
  return fs.existsSync(localDistPublic) ? localDistPublic : rootPublic;
}

function createApp({ pool, config = getConfig(), logger, metrics } = {}) {
  if (!pool) {
    throw new Error('Database pool is required to create the Express app');
  }
  if (!config.jwtSecret) {
    throw new Error('JWT_SECRET must be set in production environment');
  }

  const appLogger = logger || createLogger({
    level: config.logLevel,
    service: config.appName,
    env: config.deployEnv,
  });
  const appMetrics = metrics || createMetricsRegistry({
    service: config.appName,
    environment: config.deployEnv,
    collectDefaults: config.nodeEnv !== 'test',
  });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
      },
    },
  }));
  const allowedOrigins = Array.isArray(config.corsOrigin)
    ? config.corsOrigin
    : String(config.corsOrigin || '*').split(',').map((o) => o.trim()).filter(Boolean);
  app.use(cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(requestContextMiddleware(appMetrics, appLogger));
  app.use(createRateLimiter({ windowMs: config.rateLimitWindowMs, max: config.rateLimitMax }));

  const authService = createAuthService(pool, config);
  const productService = createProductService(pool);
  const orderService = createOrderService(pool, appMetrics);
  const authMiddleware = requireAuth(config.jwtSecret);

  app.use('/', createHealthRouter(pool, appMetrics, config));
  app.use('/api/auth', createAuthRouter(authService, authMiddleware));
  app.use('/api/products', createProductRouter(productService, authMiddleware, requireAdmin));
  app.use('/api/orders', createOrderRouter(orderService, authMiddleware));

  const publicDir = resolvePublicDir();
  app.use(express.static(publicDir, { index: 'index.html' }));

  app.get('/api/info', (_req, res) => {
    res.status(200).json({
      name: 'NuTech Digital E-Commerce',
      version: config.appVersion,
      environment: config.deployEnv,
    });
  });

  app.use('/api', notFoundHandler);
  app.get('*', (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  app.use(errorHandler(appLogger, config.nodeEnv));

  return app;
}

module.exports = { createApp };

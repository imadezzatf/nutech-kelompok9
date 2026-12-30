'use strict';

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function getConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const jwtSecret = env.JWT_SECRET || (nodeEnv === 'production' ? '' : 'dev-only-jwt-secret-change-in-prod-32b');

  return {
    nodeEnv,
    deployEnv: env.DEPLOY_ENV || nodeEnv,
    appName: 'nutech-ecommerce',
    appVersion: env.APP_VERSION || '1.0.0',
    port: toInt(env.APP_PORT || env.PORT, 3000),
    corsOrigin: (env.CORS_ORIGIN || '*').split(',').map((o) => o.trim()).filter(Boolean),
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN || '8h',
    logLevel: (env.LOG_LEVEL || 'info').toLowerCase(),
    metricsEnabled: env.METRICS_ENABLED !== 'false',
    rateLimitWindowMs: toInt(env.RATE_LIMIT_WINDOW_MS, 60000),
    rateLimitMax: toInt(env.RATE_LIMIT_MAX, 300),
    db: {
      host: env.DB_HOST || 'localhost',
      port: toInt(env.DB_PORT, 5432),
      database: env.DB_NAME || 'nutech_ecommerce',
      user: env.DB_USER || 'nutech',
      password: env.DB_PASSWORD || '',
      ssl: env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: toInt(env.DB_POOL_MAX, 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    },
    seed: {
      demoData: env.SEED_DEMO_DATA !== 'false',
      adminEmail: env.SEED_ADMIN_EMAIL || 'admin@nutech.id',
      adminPassword: env.SEED_ADMIN_PASSWORD || '',
    },
  };
}

module.exports = { getConfig, toInt };

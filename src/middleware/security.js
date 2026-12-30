'use strict';

const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');

function requestContextMiddleware(metrics, logger) {
  return (req, res, next) => {
    const start = process.hrtime.bigint();
    const requestId = req.headers['x-request-id'] || crypto.randomUUID();
    req.requestId = String(requestId).slice(0, 64);
    res.setHeader('x-request-id', req.requestId);

    metrics.httpActiveConnections.inc();
    let decremented = false;

    const finalize = () => {
      if (decremented) return;
      decremented = true;
      metrics.httpActiveConnections.dec();

      const elapsedSeconds = Number(process.hrtime.bigint() - start) / 1e9;
      const route = req.route ? `${req.baseUrl || ''}${req.route.path}` : req.path;
      const statusCode = String(res.statusCode);

      metrics.httpRequestsTotal.inc({ method: req.method, route, status_code: statusCode });
      metrics.httpRequestDurationSeconds.observe(
        { method: req.method, route, status_code: statusCode },
        elapsedSeconds
      );

      if (logger && req.path !== '/metrics') {
        const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
        logger[level]('HTTP request', {
          requestId: req.requestId,
          method: req.method,
          url: req.originalUrl,
          statusCode: res.statusCode,
          responseTimeMs: Math.round(elapsedSeconds * 100000) / 100,
          ip: req.headers['x-forwarded-for'] || req.ip || req.socket?.remoteAddress || 'unknown',
          userAgent: req.headers['user-agent'] || '',
        });
      }
    };

    res.on('finish', finalize);
    res.on('close', finalize);
    next();
  };
}

function createRateLimiter({ windowMs = 60000, max = 300 } = {}) {
  const buckets = new Map();

  function pruneExpired(now) {
    for (const [bucketKey, entry] of buckets.entries()) {
      if (now > entry.resetAt) {
        buckets.delete(bucketKey);
      }
    }
  }

  const sweepTimer = setInterval(() => pruneExpired(Date.now()), windowMs);
  if (typeof sweepTimer.unref === 'function') {
    sweepTimer.unref();
  }

  return (req, res, next) => {
    if (req.path === '/health' || req.path === '/metrics') {
      return next();
    }
    const key = req.headers['x-forwarded-for'] || req.ip || 'global';
    const now = Date.now();
    if (buckets.size > 5000) {
      pruneExpired(now);
    }
    const record = buckets.get(key);

    if (!record || now > record.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      return res.status(429).json({
        error: 'Too many requests, please try again later.',
        code: 'RATE_LIMITED',
      });
    }
    return next();
  };
}

function requireAuth(jwtSecret) {
  return (req, _res, next) => {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError(401, 'Authentication token required', 'UNAUTHORIZED'));
    }
    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError(401, 'Authentication token required', 'UNAUTHORIZED'));
    }
    try {
      req.user = jwt.verify(token, jwtSecret);
      return next();
    } catch {
      return next(new AppError(401, 'Invalid or expired token', 'INVALID_TOKEN'));
    }
  };
}

function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError(403, 'Admin privileges required', 'FORBIDDEN'));
  }
  return next();
}

module.exports = {
  requestContextMiddleware,
  createRateLimiter,
  requireAuth,
  requireAdmin,
};

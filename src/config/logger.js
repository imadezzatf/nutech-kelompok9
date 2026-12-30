'use strict';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

function createLogger(options = {}) {
  const minLevel = LEVELS[(options.level || process.env.LOG_LEVEL || 'info').toLowerCase()] || LEVELS.info;
  const service = options.service || 'nutech-ecommerce';
  const env = options.env || process.env.DEPLOY_ENV || process.env.NODE_ENV || 'development';
  const stream = options.stream || process.stdout;

  function emit(level, message, meta = {}) {
    if ((LEVELS[level] || LEVELS.info) < minLevel) {
      return null;
    }
    const entry = {
      timestamp: new Date().toISOString(),
      level: level.toUpperCase(),
      service,
      environment: env,
      message,
      ...meta,
    };
    const line = JSON.stringify(entry);
    stream.write(`${line}\n`);
    return entry;
  }

  return {
    debug: (message, meta) => emit('debug', message, meta),
    info: (message, meta) => emit('info', message, meta),
    warn: (message, meta) => emit('warn', message, meta),
    error: (message, meta) => emit('error', message, meta),
  };
}

module.exports = { createLogger, LEVELS };

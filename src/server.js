'use strict';

const http = require('node:http');
const { getConfig } = require('./config/env');
const { createLogger } = require('./config/logger');
const { createPool, initSchema, seedDatabase, waitForDatabase } = require('./db/pool');
const { createApp } = require('./app');

async function start() {
  const config = getConfig();
  const logger = createLogger({
    level: config.logLevel,
    service: config.appName,
    env: config.deployEnv,
  });

  const pool = createPool(config.db);
  pool.on('error', (err) => {
    logger.error('Unexpected idle PostgreSQL client error', { error: err.message });
  });

  await waitForDatabase(pool, logger);
  await initSchema(pool);
  await seedDatabase(pool, config.seed, logger);

  const app = createApp({ pool, config, logger });
  const server = http.createServer(app);

  server.listen(config.port, '0.0.0.0', () => {
    logger.info('NuTech E-Commerce server started', {
      port: config.port,
      version: config.appVersion,
      environment: config.deployEnv,
    });
  });

  const shutdown = (signal) => {
    logger.info('Graceful shutdown initiated', { signal });
    server.close(async () => {
      await pool.end();
      logger.info('Shutdown complete');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((err) => {
  process.stderr.write(`${JSON.stringify({ level: 'ERROR', message: 'Startup failed', error: err.message })}\n`);
  process.exit(1);
});

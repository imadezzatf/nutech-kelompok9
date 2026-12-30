'use strict';

const express = require('express');

function createHealthRouter(pool, metrics, config) {
  const router = express.Router();

  router.get('/health', async (_req, res) => {
    const payload = {
      service: config.appName,
      version: config.appVersion,
      environment: config.deployEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };

    try {
      await pool.query('SELECT 1');
      metrics.dbUpGauge.set(1);
      res.status(200).json({ status: 'healthy', database: 'connected', ...payload });
    } catch {
      metrics.dbUpGauge.set(0);
      res.status(503).json({ status: 'unhealthy', database: 'disconnected', ...payload });
    }
  });

  router.get('/ready', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.status(200).json({ ready: true });
    } catch {
      res.status(503).json({ ready: false });
    }
  });

  router.get('/metrics', async (_req, res) => {
    if (!config.metricsEnabled) {
      return res.status(404).json({ error: 'Metrics disabled' });
    }
    res.setHeader('Content-Type', metrics.register.contentType);
    res.end(await metrics.register.metrics());
  });

  return router;
}

module.exports = { createHealthRouter };

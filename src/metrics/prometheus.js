'use strict';

const client = require('prom-client');

function createMetricsRegistry(options = {}) {
  const register = new client.Registry();
  const collectDefaults = options.collectDefaults !== false;

  register.setDefaultLabels({
    service: options.service || 'nutech-ecommerce',
    environment: options.environment || process.env.DEPLOY_ENV || 'development',
  });

  if (collectDefaults) {
    client.collectDefaultMetrics({ register, prefix: 'nutech_' });
  }

  const httpRequestsTotal = new client.Counter({
    name: 'http_requests_total',
    help: 'Total HTTP requests processed by the application',
    labelNames: ['method', 'route', 'status_code'],
    registers: [register],
  });

  const httpRequestDurationSeconds = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request latency in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
    registers: [register],
  });

  const httpActiveConnections = new client.Gauge({
    name: 'http_active_connections',
    help: 'Number of currently active HTTP connections',
    registers: [register],
  });

  const ordersTotal = new client.Counter({
    name: 'ecommerce_orders_total',
    help: 'Total completed e-commerce orders',
    labelNames: ['status'],
    registers: [register],
  });

  const revenueIdrTotal = new client.Counter({
    name: 'ecommerce_revenue_idr_total',
    help: 'Total revenue from completed e-commerce orders in IDR',
    registers: [register],
  });

  const dbUpGauge = new client.Gauge({
    name: 'nutech_db_up',
    help: 'Database connectivity status (1=up, 0=down)',
    registers: [register],
  });

  const orderErrorsTotal = new client.Counter({
    name: 'ecommerce_order_errors_total',
    help: 'Total failed e-commerce orders by reason',
    labelNames: ['reason'],
    registers: [register],
  });

  return {
    register,
    httpRequestsTotal,
    httpRequestDurationSeconds,
    httpActiveConnections,
    ordersTotal,
    revenueIdrTotal,
    dbUpGauge,
    orderErrorsTotal,
  };
}

module.exports = { createMetricsRegistry };

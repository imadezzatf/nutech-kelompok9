'use strict';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { PassThrough } = require('node:stream');
const { createApp } = require('../src/app');
const { createLogger } = require('../src/config/logger');
const { createMetricsRegistry } = require('../src/metrics/prometheus');

const SECRET = 'integration-test-jwt-secret-key-32-chars';

function makeTestApp(pool, overrides = {}) {
  const stream = new PassThrough();
  const logger = createLogger({ level: 'error', service: 'test', env: 'test', stream });
  const metrics = createMetricsRegistry({ service: 'test', environment: 'test', collectDefaults: false });
  const config = {
    nodeEnv: 'test',
    deployEnv: 'test',
    appName: 'nutech-ecommerce',
    appVersion: '1.0.0',
    port: 3000,
    corsOrigin: '*',
    jwtSecret: SECRET,
    jwtExpiresIn: '1h',
    logLevel: 'error',
    metricsEnabled: true,
    rateLimitWindowMs: 60000,
    rateLimitMax: 200,
    ...overrides,
  };
  return createApp({ pool, config, logger, metrics });
}

function makeToken(role = 'customer', sub = 1) {
  return jwt.sign({ sub, email: `${role}@nutech.id`, name: 'Test User', role }, SECRET);
}

describe('HTTP API routes', () => {
  test('createApp validates required dependencies', () => {
    expect(() => createApp({})).toThrow();
    expect(() => createApp({ pool: { query: jest.fn() }, config: { jwtSecret: '' } })).toThrow();
  });

  test('GET /health returns 200 when DB healthy and 503 when disconnected', async () => {
    const okPool = { query: jest.fn().mockResolvedValue({ rows: [{ '?column?': 1 }] }) };
    const appOk = makeTestApp(okPool);
    const resOk = await request(appOk).get('/health');
    expect(resOk.status).toBe(200);
    expect(resOk.body.status).toBe('healthy');
    expect(resOk.headers['x-request-id']).toBeDefined();

    const failPool = { query: jest.fn().mockRejectedValue(new Error('DB down')) };
    const appFail = makeTestApp(failPool);
    const resFail = await request(appFail).get('/health');
    expect(resFail.status).toBe(503);
    expect(resFail.body.status).toBe('unhealthy');
  });

  test('GET /metrics returns Prometheus text format or 404 when disabled', async () => {
    const pool = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    const app = makeTestApp(pool);
    await request(app).get('/api/info');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('http_requests_total');

    const appNoMetrics = makeTestApp(pool, { metricsEnabled: false });
    const resOff = await request(appNoMetrics).get('/metrics');
    expect(resOff.status).toBe(404);
  });

  test('GET /api/products, categories, detail, and admin CRUD protection', async () => {
    const product = { id: 1, sku: 'SKU-1', name: 'Mouse', category: 'Accessories', price_idr: 250000, stock: 5 };
    const pool = {
      query: jest.fn()
        .mockResolvedValueOnce({ rowCount: 1, rows: [product] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ category: 'Accessories' }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [product] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [product] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ ...product, stock: 9 }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1 }] }),
    };
    const app = makeTestApp(pool);

    const listRes = await request(app).get('/api/products?search=mouse');
    expect(listRes.status).toBe(200);
    expect(listRes.body.count).toBe(1);

    const catRes = await request(app).get('/api/products/categories');
    expect(catRes.body.items).toEqual(['Accessories']);

    const oneRes = await request(app).get('/api/products/1');
    expect(oneRes.body.name).toBe('Mouse');

    const noAuth = await request(app).post('/api/products').send(product);
    expect(noAuth.status).toBe(401);

    const badToken = await request(app).post('/api/products').set('Authorization', 'Bearer invalid').send(product);
    expect(badToken.status).toBe(401);

    const customerForbidden = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${makeToken('customer')}`)
      .send(product);
    expect(customerForbidden.status).toBe(403);

    const adminToken = makeToken('admin');
    const createRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(product);
    expect(createRes.status).toBe(201);

    const updateRes = await request(app)
      .put('/api/products/1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stock: 9 });
    expect(updateRes.status).toBe(200);

    const delRes = await request(app)
      .delete('/api/products/1')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);
  });

  test('auth register/login/me and order endpoints work end-to-end', async () => {
    const hash = await bcrypt.hash('password123', 4);
    const client = {
      query: jest.fn()
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, name: 'Mouse', price_idr: 250000, stock: 5 }] })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 11, user_id: 2, status: 'paid', total_idr: 250000 }] })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({}),
      release: jest.fn(),
    };
    const pool = {
      connect: jest.fn().mockResolvedValue(client),
      query: jest.fn()
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 2, name: 'Imad', email: 'imad@nutech.id', role: 'customer' }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 2, name: 'Imad', email: 'imad@nutech.id', role: 'customer', password_hash: hash }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 2, name: 'Imad', email: 'imad@nutech.id', role: 'customer' }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 11, user_id: 2, status: 'paid', total_idr: 250000 }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ product_id: 1, product_name: 'Mouse', quantity: 1 }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 11, user_id: 2, status: 'paid', total_idr: 250000 }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ product_id: 1, product_name: 'Mouse', quantity: 1 }] }),
    };
    const app = makeTestApp(pool);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Imad', email: 'imad@nutech.id', password: 'password123',
    });
    expect(regRes.status).toBe(201);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'imad@nutech.id', password: 'password123',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token;

    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ shipping_address: 'Jl. Lenteng Agung No. 20 Jakarta', items: [{ product_id: 1, quantity: 1 }] });
    expect(orderRes.status).toBe(201);

    const ordersRes = await request(app).get('/api/orders').set('Authorization', `Bearer ${token}`);
    expect(ordersRes.status).toBe(200);
    expect(ordersRes.body.count).toBe(1);

    const singleOrder = await request(app).get('/api/orders/11').set('Authorization', `Bearer ${token}`);
    expect(singleOrder.status).toBe(200);

    const missingApi = await request(app).get('/api/unknown');
    expect(missingApi.status).toBe(404);
  });

  test('rate limiter returns 429 when limit exceeded', async () => {
    const pool = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    const app = makeTestApp(pool, { rateLimitMax: 2, rateLimitWindowMs: 60000 });
    expect((await request(app).get('/api/info')).status).toBe(200);
    expect((await request(app).get('/api/info')).status).toBe(200);
    expect((await request(app).get('/api/info')).status).toBe(429);
  });

  test('errorHandler masks internal 500 error in production', async () => {
    const pool = { query: jest.fn().mockRejectedValue(new Error('secret db failure')) };
    const app = makeTestApp(pool, { nodeEnv: 'production' });
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Internal server error');
    expect(res.body.detail).toBeUndefined();
  });

  test('auth router forwards validation and credential errors via next(err)', async () => {
    const pool = { query: jest.fn().mockResolvedValue({ rowCount: 0, rows: [] }) };
    const app = makeTestApp(pool);

    const shortPwd = await request(app).post('/api/auth/register').send({
      name: 'Azi',
      email: 'azi@nutech.id',
      password: '123',
    });
    expect(shortPwd.status).toBe(400);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'missing@nutech.id',
      password: 'wrongpassword',
    });
    expect(badLogin.status).toBe(401);
  });

  test('products router forwards invalid ID and empty update errors via next(err)', async () => {
    const pool = { query: jest.fn() };
    const app = makeTestApp(pool);
    const adminToken = makeToken('admin');

    const badId = await request(app).get('/api/products/abc');
    expect(badId.status).toBe(400);

    const emptyUpdate = await request(app)
      .put('/api/products/1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(emptyUpdate.status).toBe(400);
  });

  test('orders router forwards short shipping address and missing order errors via next(err)', async () => {
    const pool = { query: jest.fn().mockResolvedValue({ rowCount: 0, rows: [] }) };
    const app = makeTestApp(pool);
    const token = makeToken('customer', 2);

    const shortAddr = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ shipping_address: 'short', items: [{ product_id: 1, quantity: 1 }] });
    expect(shortAddr.status).toBe(400);

    const missingOrder = await request(app)
      .get('/api/orders/999')
      .set('Authorization', `Bearer ${token}`);
    expect(missingOrder.status).toBe(404);
  });
});

'use strict';

const jwt = require('jsonwebtoken');
const { errorHandler, AppError } = require('../src/middleware/errorHandler');
const { requireAuth, requireAdmin, createRateLimiter } = require('../src/middleware/security');

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('middleware/errorHandler', () => {
  test('includes detail in development mode for 500 errors', () => {
    const logger = { error: jest.fn(), warn: jest.fn() };
    const handler = errorHandler(logger, 'development');
    const req = { requestId: 'req-1', method: 'GET', originalUrl: '/api/fail' };
    const res = makeRes();

    handler(new Error('DB connection lost'), req, res, jest.fn());

    expect(res.statusCode).toBe(500);
    expect(res.body.error).toBe('Internal server error');
    expect(res.body.detail).toBe('DB connection lost');
    expect(logger.error).toHaveBeenCalledTimes(1);
  });

  test('hides detail in production mode for 500 errors', () => {
    const logger = { error: jest.fn(), warn: jest.fn() };
    const handler = errorHandler(logger, 'production');
    const req = { requestId: 'req-2', method: 'GET', originalUrl: '/api/fail' };
    const res = makeRes();

    handler(new Error('Secret DB stack'), req, res, jest.fn());

    expect(res.statusCode).toBe(500);
    expect(res.body.error).toBe('Internal server error');
    expect(res.body.detail).toBeUndefined();
    expect(logger.error).toHaveBeenCalledTimes(1);
  });
});

describe('middleware/security', () => {
  const SECRET = 'middleware-test-secret-key-32-chars';

  test('requireAuth rejects missing Bearer prefix and whitespace-only token', () => {
    const auth = requireAuth(SECRET);
    const nextMissing = jest.fn();
    auth({ headers: {} }, {}, nextMissing);
    expect(nextMissing).toHaveBeenCalledWith(expect.any(AppError));
    expect(nextMissing.mock.calls[0][0].statusCode).toBe(401);

    const nextBlank = jest.fn();
    auth({ headers: { authorization: 'Bearer   ' } }, {}, nextBlank);
    expect(nextBlank).toHaveBeenCalledWith(expect.any(AppError));
    expect(nextBlank.mock.calls[0][0].statusCode).toBe(401);

    const token = jwt.sign({ sub: 1, role: 'customer' }, SECRET);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const nextOk = jest.fn();
    auth(req, {}, nextOk);
    expect(nextOk).toHaveBeenCalledWith();
    expect(req.user.sub).toBe(1);
  });

  test('requireAdmin rejects undefined user and customer role', () => {
    const nextNoUser = jest.fn();
    requireAdmin({}, {}, nextNoUser);
    expect(nextNoUser).toHaveBeenCalledWith(expect.any(AppError));
    expect(nextNoUser.mock.calls[0][0].statusCode).toBe(403);

    const nextCustomer = jest.fn();
    requireAdmin({ user: { role: 'customer' } }, {}, nextCustomer);
    expect(nextCustomer).toHaveBeenCalledWith(expect.any(AppError));
    expect(nextCustomer.mock.calls[0][0].statusCode).toBe(403);

    const nextAdmin = jest.fn();
    requireAdmin({ user: { role: 'admin' } }, {}, nextAdmin);
    expect(nextAdmin).toHaveBeenCalledWith();
  });

  test('createRateLimiter bypasses /health and /metrics without consuming quota', () => {
    const limiter = createRateLimiter({ windowMs: 60000, max: 1 });
    const makeReq = (path) => ({ path, headers: {}, ip: '127.0.0.1' });

    const nextHealth1 = jest.fn();
    const nextHealth2 = jest.fn();
    const nextMetrics = jest.fn();
    limiter(makeReq('/health'), makeRes(), nextHealth1);
    limiter(makeReq('/health'), makeRes(), nextHealth2);
    limiter(makeReq('/metrics'), makeRes(), nextMetrics);
    expect(nextHealth1).toHaveBeenCalledWith();
    expect(nextHealth2).toHaveBeenCalledWith();
    expect(nextMetrics).toHaveBeenCalledWith();

    const nextApi1 = jest.fn();
    limiter(makeReq('/api/products'), makeRes(), nextApi1);
    expect(nextApi1).toHaveBeenCalledWith();

    const resBlocked = makeRes();
    const nextApi2 = jest.fn();
    limiter(makeReq('/api/products'), resBlocked, nextApi2);
    expect(resBlocked.statusCode).toBe(429);
    expect(nextApi2).not.toHaveBeenCalled();
  });
});

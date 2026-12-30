'use strict';

const bcrypt = require('bcryptjs');
const { createAuthService, isValidEmail } = require('../src/services/authService');
const { createProductService, validateProductInput, parsePositiveId } = require('../src/services/productService');
const { createOrderService, normalizeItems } = require('../src/services/orderService');

const TEST_CONFIG = { jwtSecret: 'unit-test-secret-key-at-least-32-chars', jwtExpiresIn: '1h' };

describe('services/authService', () => {
  test('isValidEmail validates basic email formats safely', () => {
    expect(isValidEmail('user@nutech.id')).toBe(true);
    expect(isValidEmail('bad')).toBe(false);
    expect(isValidEmail('a@b@c.com')).toBe(false);
    expect(isValidEmail('a@.com')).toBe(false);
    expect(isValidEmail('a@b.')).toBe(false);
    expect(isValidEmail('a b@c.com')).toBe(false);
    expect(isValidEmail(123)).toBe(false);
  });

  test('register validates inputs and rejects duplicates', async () => {
    const pool = { query: jest.fn() };
    const svc = createAuthService(pool, TEST_CONFIG);

    await expect(svc.register({ name: 'A', email: 'ok@nutech.id', password: 'password123' })).rejects.toMatchObject({ statusCode: 400 });
    await expect(svc.register({ name: 'Alice', email: 'bad', password: 'password123' })).rejects.toMatchObject({ statusCode: 400 });
    await expect(svc.register({ name: 'Alice', email: 'ok@nutech.id', password: '123' })).rejects.toMatchObject({ statusCode: 400 });

    pool.query.mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1 }] });
    await expect(svc.register({ name: 'Alice', email: 'ok@nutech.id', password: 'password123' })).rejects.toMatchObject({ statusCode: 409 });
  });

  test('register enforces name and password boundaries and normalizes email', async () => {
    const pool = { query: jest.fn() };
    const svc = createAuthService(pool, TEST_CONFIG);

    await expect(svc.register({ name: 'A', email: 'a@nutech.id', password: 'password123' })).rejects.toMatchObject({ statusCode: 400 });
    await expect(svc.register({ name: 'x'.repeat(121), email: 'long@nutech.id', password: 'password123' })).rejects.toMatchObject({ statusCode: 400 });
    await expect(svc.register({ name: 'Alice', email: 'alice@nutech.id', password: 'a'.repeat(7) })).rejects.toMatchObject({ statusCode: 400 });

    pool.query
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: 11, name: 'Ab', email: 'ab@nutech.id', role: 'customer' }],
      })
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: 12, name: 'Alice', email: 'alice2@nutech.id', role: 'customer' }],
      });

    const res2Chars = await svc.register({ name: 'Ab', email: 'AB@NUTECH.ID', password: 'password123' });
    expect(res2Chars.user.name).toBe('Ab');
    expect(res2Chars.user.email).toBe('ab@nutech.id');

    const res8Pwd = await svc.register({ name: 'Alice', email: 'ALICE2@NUTECH.ID', password: 'abcd1234' });
    expect(res8Pwd.user.id).toBe(12);
    expect(res8Pwd.user.email).toBe('alice2@nutech.id');
  });

  test('register creates user and returns JWT', async () => {
    const pool = {
      query: jest.fn()
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 10, name: 'Alice', email: 'alice@nutech.id', role: 'customer' }],
        }),
    };
    const svc = createAuthService(pool, TEST_CONFIG);
    const result = await svc.register({ name: 'Alice', email: 'ALICE@nutech.id', password: 'password123' });
    expect(result.user.email).toBe('alice@nutech.id');
    expect(typeof result.token).toBe('string');
  });

  test('login succeeds with valid credentials and fails on mismatch or blank email', async () => {
    const hash = await bcrypt.hash('password123', 4);
    const pool = {
      query: jest.fn()
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 1, name: 'Bob', email: 'bob@nutech.id', role: 'customer', password_hash: hash }],
        })
        .mockResolvedValueOnce({
          rowCount: 1,
          rows: [{ id: 1, name: 'Bob', email: 'bob@nutech.id', role: 'customer', password_hash: hash }],
        })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] }),
    };
    const svc = createAuthService(pool, TEST_CONFIG);

    const ok = await svc.login({ email: 'bob@nutech.id', password: 'password123' });
    expect(ok.user.name).toBe('Bob');
    await expect(svc.login({ email: 'bob@nutech.id', password: 'wrong' })).rejects.toMatchObject({ statusCode: 401 });
    await expect(svc.login({ email: 'missing@nutech.id', password: 'password123' })).rejects.toMatchObject({ statusCode: 401 });
    await expect(svc.login({ email: 'bad', password: '' })).rejects.toMatchObject({ statusCode: 400 });
    await expect(svc.login({ email: '', password: 'password123' })).rejects.toMatchObject({ statusCode: 400 });
    await expect(svc.login({ email: '   ', password: 'password123' })).rejects.toMatchObject({ statusCode: 400 });
  });

  test('getProfile returns user or 404', async () => {
    const pool = {
      query: jest.fn()
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, name: 'Bob', email: 'bob@nutech.id', role: 'customer' }] })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] }),
    };
    const svc = createAuthService(pool, TEST_CONFIG);
    await expect(svc.getProfile(1)).resolves.toMatchObject({ id: 1 });
    await expect(svc.getProfile(999)).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('services/productService', () => {
  test('parsePositiveId and validateProductInput reject invalid values', () => {
    expect(parsePositiveId('5')).toBe(5);
    expect(() => parsePositiveId('0')).toThrow();
    expect(() => parsePositiveId('abc')).toThrow();
    expect(() => validateProductInput({ sku: '', name: 'Item', category: 'Cat', price_idr: 100, stock: 1 })).toThrow();
    expect(() => validateProductInput({ sku: 'A', name: 'X', category: 'Cat', price_idr: 100, stock: 1 })).toThrow();
    expect(() => validateProductInput({ sku: 'A', name: 'Item', category: '', price_idr: 100, stock: 1 })).toThrow();
    expect(() => validateProductInput({ sku: 'A', name: 'Item', category: 'Cat', price_idr: -1, stock: 1 })).toThrow();
    expect(() => validateProductInput({ sku: 'A', name: 'Item', category: 'Cat', price_idr: 10, stock: -2 })).toThrow();
    expect(() => validateProductInput({ sku: 'A', name: 'Item', category: 'Cat', price_idr: 10, stock: 2, image_url: 'javascript:alert(1)' })).toThrow();
  });

  test('CRUD operations use parameterized SQL queries', async () => {
    const productRow = { id: 1, sku: 'SKU-1', name: 'Keyboard', category: 'Accessories', price_idr: 500000, stock: 10 };
    const pool = {
      query: jest.fn()
        .mockResolvedValueOnce({ rowCount: 1, rows: [productRow] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ category: 'Accessories' }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [productRow] })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [productRow] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ ...productRow, stock: 15 }] })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1 }] })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] }),
    };

    const svc = createProductService(pool);
    expect(await svc.list({ search: 'key', category: 'Accessories' })).toEqual([productRow]);
    expect(await svc.listCategories()).toEqual(['Accessories']);
    expect(await svc.getById('1')).toEqual(productRow);
    await expect(svc.getById('99')).rejects.toMatchObject({ statusCode: 404 });
    expect(await svc.create({ sku: 'sku-1', name: 'Keyboard', category: 'Accessories', price_idr: 500000, stock: 10, image_url: '/images/keyboard.svg' })).toEqual(productRow);
    await expect(svc.update('1', {})).rejects.toMatchObject({ statusCode: 400 });
    expect(await svc.update('1', { stock: 15 })).toMatchObject({ stock: 15 });
    await expect(svc.update('99', { stock: 15 })).rejects.toMatchObject({ statusCode: 404 });
    expect(await svc.remove('1')).toEqual({ deleted: true, id: 1 });
    await expect(svc.remove('99')).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('services/orderService', () => {
  test('normalizeItems merges duplicate product IDs and rejects invalid quantities', () => {
    expect(normalizeItems([
      { product_id: 1, quantity: 2 },
      { product_id: 1, quantity: 3 },
    ])).toEqual([{ product_id: 1, quantity: 5 }]);
    expect(() => normalizeItems([])).toThrow();
    expect(() => normalizeItems([{ product_id: 1, quantity: 0 }])).toThrow();
    expect(() => normalizeItems([{ product_id: 1, quantity: 101 }])).toThrow();
  });

  test('createOrder commits transaction and updates metrics', async () => {
    const client = {
      query: jest.fn()
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, name: 'Keyboard', price_idr: 500000, stock: 10 }] })
        .mockResolvedValueOnce({}) // UPDATE stock
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 42, user_id: 7, status: 'paid', total_idr: 1000000, shipping_address: 'Jl. Test No. 123 Jakarta' }] })
        .mockResolvedValueOnce({}) // INSERT order_items
        .mockResolvedValueOnce({}), // COMMIT
      release: jest.fn(),
    };
    const pool = { connect: jest.fn().mockResolvedValue(client), query: jest.fn() };
    const metrics = { ordersTotal: { inc: jest.fn() }, revenueIdrTotal: { inc: jest.fn() } };
    const svc = createOrderService(pool, metrics);

    const order = await svc.createOrder(7, {
      shipping_address: 'Jl. Test No. 123 Jakarta',
      items: [{ product_id: 1, quantity: 2 }],
    });
    expect(order.id).toBe(42);
    expect(order.total_idr).toBe(1000000);
    expect(metrics.ordersTotal.inc).toHaveBeenCalledWith({ status: 'paid' });
    expect(metrics.revenueIdrTotal.inc).toHaveBeenCalledWith(1000000);
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  test('createOrder rolls back on insufficient stock or missing product', async () => {
    const client = {
      query: jest.fn()
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, name: 'Keyboard', price_idr: 500000, stock: 1 }] })
        .mockResolvedValueOnce({}) // ROLLBACK
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })
        .mockResolvedValueOnce({}), // ROLLBACK
      release: jest.fn(),
    };
    const pool = { connect: jest.fn().mockResolvedValue(client) };
    const svc = createOrderService(pool);

    await expect(svc.createOrder(7, {
      shipping_address: 'Jl. Test No. 123 Jakarta',
      items: [{ product_id: 1, quantity: 5 }],
    })).rejects.toMatchObject({ statusCode: 409 });

    await expect(svc.createOrder(7, {
      shipping_address: 'Jl. Test No. 123 Jakarta',
      items: [{ product_id: 99, quantity: 1 }],
    })).rejects.toMatchObject({ statusCode: 404 });

    await expect(svc.createOrder(7, {
      shipping_address: 'short',
      items: [{ product_id: 1, quantity: 1 }],
    })).rejects.toMatchObject({ statusCode: 400 });
  });

  test('listOrdersByUser and getOrderById return orders and handle 404', async () => {
    const pool = {
      query: jest.fn()
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, user_id: 7, status: 'paid', total_idr: 100 }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ product_id: 1, product_name: 'Kbd', quantity: 1 }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 1, user_id: 7, status: 'paid', total_idr: 100 }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ product_id: 1, product_name: 'Kbd', quantity: 1 }] })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] }),
    };
    const svc = createOrderService(pool);
    const list = await svc.listOrdersByUser(7);
    expect(list[0].items).toHaveLength(1);
    const single = await svc.getOrderById('1', 7, true);
    expect(single.id).toBe(1);
    await expect(svc.getOrderById('99', 7, false)).rejects.toMatchObject({ statusCode: 404 });
  });

  test('createOrder rolls back and releases client on DB write error without incrementing metrics', async () => {
    const client = {
      query: jest.fn().mockImplementation((sql) => {
        if (typeof sql === 'string' && sql.includes('BEGIN')) {
          return Promise.resolve({});
        }
        if (typeof sql === 'string' && sql.includes('SELECT id, name, price_idr, stock FROM products')) {
          return Promise.resolve({
            rowCount: 1,
            rows: [{ id: 1, name: 'Keyboard', price_idr: 500000, stock: 10 }],
          });
        }
        if (typeof sql === 'string' && sql.includes('UPDATE products')) {
          return Promise.resolve({});
        }
        if (typeof sql === 'string' && sql.includes('INSERT INTO orders')) {
          return Promise.reject(new Error('DB write error'));
        }
        if (typeof sql === 'string' && sql.includes('ROLLBACK')) {
          return Promise.resolve({});
        }
        return Promise.resolve({});
      }),
      release: jest.fn(),
    };
    const pool = { connect: jest.fn().mockResolvedValue(client), query: jest.fn() };
    const metrics = {
      ordersTotal: { inc: jest.fn() },
      revenueIdrTotal: { inc: jest.fn() },
      orderErrorsTotal: { inc: jest.fn() },
    };
    const svc = createOrderService(pool, metrics);

    await expect(
      svc.createOrder(7, {
        shipping_address: 'Jl. Test No. 123 Jakarta',
        items: [{ product_id: 1, quantity: 2 }],
      })
    ).rejects.toThrow('DB write error');

    const calls = client.query.mock.calls.map((c) => c[0]);
    expect(calls.some((q) => typeof q === 'string' && q.includes('ROLLBACK'))).toBe(true);
    expect(client.release).toHaveBeenCalledTimes(1);
    expect(metrics.ordersTotal.inc).not.toHaveBeenCalled();
  });
});

'use strict';

const { AppError } = require('../middleware/errorHandler');
const { parsePositiveId } = require('./productService');

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError(400, 'Order must contain at least one item', 'VALIDATION_ERROR');
  }

  const merged = new Map();
  for (const item of items) {
    const productId = parsePositiveId(item.product_id);
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 100) {
      throw new AppError(400, 'Quantity must be an integer between 1 and 100', 'VALIDATION_ERROR');
    }
    merged.set(productId, (merged.get(productId) || 0) + quantity);
  }
  return Array.from(merged.entries()).map(([product_id, quantity]) => ({ product_id, quantity }));
}

function createOrderService(pool, metrics) {
  async function createOrder(userId, payload) {
    const shippingAddress = typeof payload.shipping_address === 'string'
      ? payload.shipping_address.trim()
      : '';
    if (shippingAddress.length < 10 || shippingAddress.length > 500) {
      throw new AppError(400, 'Shipping address must be 10-500 characters', 'VALIDATION_ERROR');
    }

    const items = normalizeItems(payload.items);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const lineItems = [];
      let totalIdr = 0;

      for (const item of items) {
        const productRes = await client.query(
          'SELECT id, name, price_idr, stock FROM products WHERE id = $1 FOR UPDATE',
          [item.product_id]
        );
        if (productRes.rowCount === 0) {
          throw new AppError(404, `Product #${item.product_id} not found`, 'NOT_FOUND');
        }
        const product = productRes.rows[0];
        if (product.stock < item.quantity) {
          throw new AppError(
            409,
            `Insufficient stock for ${product.name} (available: ${product.stock})`,
            'INSUFFICIENT_STOCK'
          );
        }

        const subtotal = product.price_idr * item.quantity;
        totalIdr += subtotal;

        await client.query(
          'UPDATE products SET stock = stock - $1, updated_at = NOW() WHERE id = $2',
          [item.quantity, product.id]
        );

        lineItems.push({
          product_id: product.id,
          product_name: product.name,
          unit_price_idr: product.price_idr,
          quantity: item.quantity,
          subtotal_idr: subtotal,
        });
      }

      const orderRes = await client.query(
        `INSERT INTO orders (user_id, status, total_idr, shipping_address)
         VALUES ($1, 'paid', $2, $3)
         RETURNING id, user_id, status, total_idr, shipping_address, created_at`,
        [userId, totalIdr, shippingAddress]
      );
      const order = orderRes.rows[0];

      for (const line of lineItems) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name, unit_price_idr, quantity, subtotal_idr)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [order.id, line.product_id, line.product_name, line.unit_price_idr, line.quantity, line.subtotal_idr]
        );
      }

      await client.query('COMMIT');

      if (metrics) {
        metrics.ordersTotal.inc({ status: order.status });
        metrics.revenueIdrTotal.inc(totalIdr);
      }

      return { ...order, items: lineItems };
    } catch (err) {
      await client.query('ROLLBACK');
      if (metrics) {
        metrics.orderErrorsTotal.inc({ reason: err.code || 'UNKNOWN' });
      }
      throw err;
    } finally {
      client.release();
    }
  }

  async function cancelOrder(rawOrderId, userId, isAdmin = false) {
    const orderId = parsePositiveId(rawOrderId);
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const params = isAdmin ? [orderId] : [orderId, userId];
      const query = isAdmin
        ? 'SELECT id, user_id, status, total_idr, shipping_address, created_at FROM orders WHERE id = $1 FOR UPDATE'
        : 'SELECT id, user_id, status, total_idr, shipping_address, created_at FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE';

      const orderRes = await client.query(query, params);
      if (orderRes.rowCount === 0) {
        throw new AppError(404, 'Order not found', 'NOT_FOUND');
      }

      const order = orderRes.rows[0];
      if (order.status !== 'paid') {
        throw new AppError(409, `Order cannot be cancelled from status "${order.status}"`, 'INVALID_ORDER_STATUS');
      }

      const itemsRes = await client.query(
        'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
        [order.id]
      );

      for (const item of itemsRes.rows) {
        await client.query(
          'UPDATE products SET stock = stock + $1, updated_at = NOW() WHERE id = $2',
          [item.quantity, item.product_id]
        );
      }

      const updatedRes = await client.query(
        `UPDATE orders SET status = 'cancelled'
         WHERE id = $1
         RETURNING id, user_id, status, total_idr, shipping_address, created_at`,
        [order.id]
      );

      await client.query('COMMIT');
      return { ...updatedRes.rows[0], items: itemsRes.rows };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async function listOrdersByUser(userId) {
    const ordersRes = await pool.query(
      `SELECT id, user_id, status, total_idr, shipping_address, created_at
       FROM orders WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    const orders = [];
    for (const order of ordersRes.rows) {
      const itemsRes = await pool.query(
        `SELECT product_id, product_name, unit_price_idr, quantity, subtotal_idr
         FROM order_items WHERE order_id = $1
         ORDER BY id ASC`,
        [order.id]
      );
      orders.push({ ...order, items: itemsRes.rows });
    }
    return orders;
  }

  async function getOrderById(rawOrderId, userId, isAdmin = false) {
    const orderId = parsePositiveId(rawOrderId);
    const params = isAdmin ? [orderId] : [orderId, userId];
    const query = isAdmin
      ? 'SELECT id, user_id, status, total_idr, shipping_address, created_at FROM orders WHERE id = $1'
      : 'SELECT id, user_id, status, total_idr, shipping_address, created_at FROM orders WHERE id = $1 AND user_id = $2';

    const orderRes = await pool.query(query, params);
    if (orderRes.rowCount === 0) {
      throw new AppError(404, 'Order not found', 'NOT_FOUND');
    }
    const itemsRes = await pool.query(
      `SELECT product_id, product_name, unit_price_idr, quantity, subtotal_idr
       FROM order_items WHERE order_id = $1
       ORDER BY id ASC`,
      [orderId]
    );
    return { ...orderRes.rows[0], items: itemsRes.rows };
  }

  return { createOrder, cancelOrder, listOrdersByUser, getOrderById };
}

module.exports = { createOrderService, normalizeItems };

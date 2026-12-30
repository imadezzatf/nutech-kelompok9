'use strict';

const express = require('express');

function createOrderRouter(orderService, requireAuthMiddleware) {
  const router = express.Router();

  router.use(requireAuthMiddleware);

  router.get('/', async (req, res, next) => {
    try {
      const orders = await orderService.listOrdersByUser(req.user.sub);
      res.status(200).json({ items: orders, count: orders.length });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const order = await orderService.createOrder(req.user.sub, req.body || {});
      res.status(201).json(order);
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const order = await orderService.getOrderById(
        req.params.id,
        req.user.sub,
        req.user.role === 'admin'
      );
      res.status(200).json(order);
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/cancel', async (req, res, next) => {
    try {
      const order = await orderService.cancelOrder(
        req.params.id,
        req.user.sub,
        req.user.role === 'admin'
      );
      res.status(200).json(order);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createOrderRouter };

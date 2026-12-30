'use strict';

const express = require('express');

function createProductRouter(productService, requireAuthMiddleware, requireAdminMiddleware) {
  const router = express.Router();

  router.get('/', async (req, res, next) => {
    try {
      const filters = {
        search: String(req.query.search || ''),
        category: String(req.query.category || ''),
        minPrice: req.query.minPrice,
        maxPrice: req.query.maxPrice,
        sort: String(req.query.sort || ''),
      };
      if (req.query.page !== undefined || req.query.limit !== undefined) {
        const paginated = await productService.listWithPagination({
          ...filters,
          page: req.query.page,
          limit: req.query.limit,
        });
        res.status(200).json(paginated);
        return;
      }
      const products = await productService.list(filters);
      res.status(200).json({ items: products, count: products.length });
    } catch (err) {
      next(err);
    }
  });

  router.get('/categories', async (_req, res, next) => {
    try {
      const categories = await productService.listCategories();
      res.status(200).json({ items: categories });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const product = await productService.getById(req.params.id);
      res.status(200).json(product);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireAuthMiddleware, requireAdminMiddleware, async (req, res, next) => {
    try {
      const created = await productService.create(req.body || {});
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', requireAuthMiddleware, requireAdminMiddleware, async (req, res, next) => {
    try {
      const updated = await productService.update(req.params.id, req.body || {});
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', requireAuthMiddleware, requireAdminMiddleware, async (req, res, next) => {
    try {
      const deleted = await productService.remove(req.params.id);
      res.status(200).json(deleted);
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createProductRouter };

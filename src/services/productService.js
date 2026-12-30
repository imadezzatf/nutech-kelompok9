'use strict';

const { AppError } = require('../middleware/errorHandler');

const SORT_MAP = {
  price_asc: 'price_idr ASC',
  price_desc: 'price_idr DESC',
  newest: 'created_at DESC',
  default: 'id ASC',
};

function parseNonNegativeInt(rawValue) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return null;
  }
  const num = Number(rawValue);
  if (!Number.isInteger(num) || num < 0) {
    return null;
  }
  return num;
}

function parsePositiveInt(rawValue, fallback, max) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return fallback;
  }
  const num = Number(rawValue);
  if (!Number.isInteger(num) || num <= 0) {
    return fallback;
  }
  return max ? Math.min(num, max) : num;
}

function parsePositiveId(rawId) {
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || id <= 0 || String(id) !== String(rawId).trim()) {
    throw new AppError(400, 'Invalid numeric ID', 'VALIDATION_ERROR');
  }
  return id;
}

function validateProductInput(input, { partial = false } = {}) {
  const data = {};

  if (!partial || input.sku !== undefined) {
    const sku = typeof input.sku === 'string' ? input.sku.trim().toUpperCase() : '';
    if (!sku || sku.length > 40) {
      throw new AppError(400, 'SKU is required (max 40 chars)', 'VALIDATION_ERROR');
    }
    data.sku = sku;
  }

  if (!partial || input.name !== undefined) {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (name.length < 2 || name.length > 160) {
      throw new AppError(400, 'Product name must be 2-160 chars', 'VALIDATION_ERROR');
    }
    data.name = name;
  }

  if (!partial || input.category !== undefined) {
    const category = typeof input.category === 'string' ? input.category.trim() : '';
    if (!category || category.length > 80) {
      throw new AppError(400, 'Category is required (max 80 chars)', 'VALIDATION_ERROR');
    }
    data.category = category;
  }

  if (!partial || input.description !== undefined) {
    data.description = typeof input.description === 'string' ? input.description.trim().slice(0, 1000) : '';
  }

  if (!partial || input.price_idr !== undefined) {
    const price = Number(input.price_idr);
    if (!Number.isInteger(price) || price < 0) {
      throw new AppError(400, 'Price must be a non-negative integer', 'VALIDATION_ERROR');
    }
    data.price_idr = price;
  }

  if (!partial || input.stock !== undefined) {
    const stock = Number(input.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      throw new AppError(400, 'Stock must be a non-negative integer', 'VALIDATION_ERROR');
    }
    data.stock = stock;
  }

  if (!partial || input.image_url !== undefined) {
    const url = typeof input.image_url === 'string' ? input.image_url.trim() : '';
    if (url && !url.startsWith('/') && !url.startsWith('https://')) {
      throw new AppError(400, 'Image URL must be relative or https://', 'VALIDATION_ERROR');
    }
    data.image_url = url.slice(0, 255);
  }

  return data;
}

function buildFilterClauses({ search = '', category = '', minPrice, maxPrice }) {
  const clauses = [];
  const params = [];

  if (search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    clauses.push(`(LOWER(name) LIKE $${params.length} OR LOWER(description) LIKE $${params.length})`);
  }
  if (category.trim() && category.trim().toLowerCase() !== 'all') {
    params.push(category.trim().toLowerCase());
    clauses.push(`LOWER(category) = $${params.length}`);
  }

  const parsedMinPrice = parseNonNegativeInt(minPrice);
  if (parsedMinPrice !== null) {
    params.push(parsedMinPrice);
    clauses.push(`price_idr >= $${params.length}`);
  }

  const parsedMaxPrice = parseNonNegativeInt(maxPrice);
  if (parsedMaxPrice !== null) {
    params.push(parsedMaxPrice);
    clauses.push(`price_idr <= $${params.length}`);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  return { whereSql, params };
}

function createProductService(pool) {
  async function list({ search = '', category = '', minPrice, maxPrice, sort = '' } = {}) {
    const { whereSql, params } = buildFilterClauses({ search, category, minPrice, maxPrice });
    const orderBy = SORT_MAP[sort] || SORT_MAP.default;

    const result = await pool.query(
      `SELECT id, sku, name, category, description, price_idr, stock, image_url, created_at, updated_at
       FROM products ${whereSql}
       ORDER BY ${orderBy}`,
      params
    );
    return result.rows;
  }

  async function listWithPagination({ search = '', category = '', minPrice, maxPrice, sort = '', page, limit } = {}) {
    const { whereSql, params } = buildFilterClauses({ search, category, minPrice, maxPrice });
    const orderBy = SORT_MAP[sort] || SORT_MAP.default;
    const safePage = parsePositiveInt(page, 1);
    const safeLimit = parsePositiveInt(limit, 20, 50);
    const offset = (safePage - 1) * safeLimit;

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM products ${whereSql}`,
      params
    );
    const total = Number(countResult.rows?.[0]?.total ?? 0);
    const totalPages = total === 0 ? 1 : Math.ceil(total / safeLimit);

    const queryParams = [...params, safeLimit, offset];
    const result = await pool.query(
      `SELECT id, sku, name, category, description, price_idr, stock, image_url, created_at, updated_at
       FROM products ${whereSql}
       ORDER BY ${orderBy}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      queryParams
    );

    return {
      items: result.rows,
      count: result.rows.length,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages,
      },
    };
  }

  async function listCategories() {
    const result = await pool.query('SELECT DISTINCT category FROM products ORDER BY category ASC');
    return result.rows.map((row) => row.category);
  }

  async function getById(rawId) {
    const id = parsePositiveId(rawId);
    const result = await pool.query(
      `SELECT id, sku, name, category, description, price_idr, stock, image_url, created_at, updated_at
       FROM products WHERE id = $1`,
      [id]
    );
    if (result.rowCount === 0) {
      throw new AppError(404, 'Product not found', 'NOT_FOUND');
    }
    return result.rows[0];
  }

  async function create(input) {
    const data = validateProductInput(input, { partial: false });
    const result = await pool.query(
      `INSERT INTO products (sku, name, category, description, price_idr, stock, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, sku, name, category, description, price_idr, stock, image_url, created_at, updated_at`,
      [data.sku, data.name, data.category, data.description, data.price_idr, data.stock, data.image_url]
    );
    return result.rows[0];
  }

  async function update(rawId, input) {
    const id = parsePositiveId(rawId);
    const data = validateProductInput(input, { partial: true });
    const fields = Object.keys(data);
    if (fields.length === 0) {
      throw new AppError(400, 'No fields provided for update', 'VALIDATION_ERROR');
    }

    const setClauses = fields.map((key, idx) => `${key} = $${idx + 1}`);
    const values = fields.map((key) => data[key]);
    values.push(id);

    const result = await pool.query(
      `UPDATE products SET ${setClauses.join(', ')}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING id, sku, name, category, description, price_idr, stock, image_url, created_at, updated_at`,
      values
    );
    if (result.rowCount === 0) {
      throw new AppError(404, 'Product not found', 'NOT_FOUND');
    }
    return result.rows[0];
  }

  async function remove(rawId) {
    const id = parsePositiveId(rawId);
    const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      throw new AppError(404, 'Product not found', 'NOT_FOUND');
    }
    return { deleted: true, id };
  }

  return { list, listWithPagination, listCategories, getById, create, update, remove };
}

module.exports = { createProductService, validateProductInput, parsePositiveId };

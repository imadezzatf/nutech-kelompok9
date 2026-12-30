'use strict';

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const SEED_PRODUCTS = [
  {
    sku: 'NTD-KBD-001',
    name: 'NuTech Mechanical Keyboard TKL',
    category: 'Accessories',
    description: 'Hot-swappable mechanical keyboard with tactile switches and RGB backlight.',
    price_idr: 850000,
    stock: 25,
    image_url: '/images/keyboard.svg',
  },
  {
    sku: 'NTD-MOU-002',
    name: 'NuTech Ergonomic Wireless Mouse',
    category: 'Accessories',
    description: 'Silent dual-mode wireless mouse with USB-C fast charging and 16000 DPI sensor.',
    price_idr: 425000,
    stock: 40,
    image_url: '/images/mouse.svg',
  },
  {
    sku: 'NTD-MON-003',
    name: 'NuTech 27" IPS QHD Monitor',
    category: 'Display',
    description: '27-inch 144Hz IPS monitor with 99% sRGB color accuracy for developers and creators.',
    price_idr: 3650000,
    stock: 15,
    image_url: '/images/monitor.svg',
  },
  {
    sku: 'NTD-HST-004',
    name: 'NuTech Studio ANC Headset',
    category: 'Audio',
    description: 'Active noise-cancelling headset with clear boom mic for remote standups.',
    price_idr: 1290000,
    stock: 20,
    image_url: '/images/headset.svg',
  },
  {
    sku: 'NTD-HUB-005',
    name: 'NuTech USB-C 8-in-1 Docking Hub',
    category: 'Connectivity',
    description: 'HDMI 4K, Gigabit Ethernet, SD reader, and 100W PD pass-through charging.',
    price_idr: 590000,
    stock: 32,
    image_url: '/images/hub.svg',
  },
  {
    sku: 'NTD-BAG-006',
    name: 'NuTech Urban Tech Backpack 20L',
    category: 'Lifestyle',
    description: 'Water-resistant commuter backpack with padded 16-inch laptop compartment.',
    price_idr: 675000,
    stock: 18,
    image_url: '/images/backpack.svg',
  },
];

function createPool(dbConfig) {
  return new Pool(dbConfig);
}

async function initSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(160) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'customer',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      sku VARCHAR(40) UNIQUE NOT NULL,
      name VARCHAR(160) NOT NULL,
      category VARCHAR(80) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price_idr INTEGER NOT NULL CHECK (price_idr >= 0),
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      image_url VARCHAR(255) NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      status VARCHAR(30) NOT NULL DEFAULT 'paid',
      total_idr INTEGER NOT NULL CHECK (total_idr >= 0),
      shipping_address TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
      product_name VARCHAR(160) NOT NULL,
      unit_price_idr INTEGER NOT NULL CHECK (unit_price_idr >= 0),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      subtotal_idr INTEGER NOT NULL CHECK (subtotal_idr >= 0)
    );
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
  `);
}

async function seedDatabase(pool, seedConfig, logger) {
  if (!seedConfig.demoData) {
    return;
  }

  for (const product of SEED_PRODUCTS) {
    await pool.query(
      `INSERT INTO products (sku, name, category, description, price_idr, stock, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (sku) DO NOTHING`,
      [
        product.sku,
        product.name,
        product.category,
        product.description,
        product.price_idr,
        product.stock,
        product.image_url,
      ]
    );
  }

  if (seedConfig.adminEmail && seedConfig.adminPassword) {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [
      seedConfig.adminEmail.toLowerCase(),
    ]);
    if (existing.rowCount === 0) {
      const hash = await bcrypt.hash(seedConfig.adminPassword, 10);
      await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, 'admin')`,
        ['NuTech Admin', seedConfig.adminEmail.toLowerCase(), hash]
      );
      if (logger) {
        logger.info('Seeded admin user', { email: seedConfig.adminEmail.toLowerCase() });
      }
    }
  }
}

async function waitForDatabase(pool, logger, maxAttempts = 15, delayMs = 2000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await pool.query('SELECT 1');
      if (logger) {
        logger.info('Database connection established', { attempt });
      }
      return;
    } catch (err) {
      if (logger) {
        logger.warn('Database not ready yet, retrying', { attempt, maxAttempts, error: err.message });
      }
      if (attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

module.exports = {
  createPool,
  initSchema,
  seedDatabase,
  waitForDatabase,
  SEED_PRODUCTS,
};

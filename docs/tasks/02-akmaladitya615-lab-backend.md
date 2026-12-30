# Tugas Teknis #2 — `akmaladitya615-lab` (Backend API & Database Engineer)

- **Komponen UAS:** Objek Aplikasi E-Commerce (Node.js + Express + PostgreSQL)
- **Branch kerja:** `feature/backend-enhancements`
- **File fokus:** `src/db/pool.js`, `src/services/productService.js`, `src/routes/products.js`, `src/services/orderService.js`, `src/routes/orders.js`, `src/routes/health.js`, `src/server.js`

---

## 0. Setup Awal

```bash
git clone https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git
cd nutech-kelompok9-ecommerce
git config --local user.name "Akmal Aditya Lokananta"
git config --local user.email "EMAIL_GITHUB_TERVERIFIKASI_KAMU"

git checkout develop
git pull origin develop
git checkout -b feature/backend-enhancements
npm install
```

---

## 5 Commit Bermakna (Kerjakan Berurutan)

### Commit 1 — Filter Rentang Harga & Sorting Produk Aman (Allowlist)
- **File:** `src/services/productService.js`, `src/routes/products.js`
- **Detail teknis:**
  - Di `list({ search, category, minPrice, maxPrice, sort })`:
    - Tambahkan filter parameterized: `price_idr >= $n` dan `price_idr <= $n` bila `minPrice`/`maxPrice` valid integer ≥ 0.
    - Gunakan allowlist mapping (bukan interpolasi langsung dari query user!):
      ```js
      const SORT_MAP = {
        price_asc: 'price_idr ASC',
        price_desc: 'price_idr DESC',
        newest: 'created_at DESC',
        default: 'id ASC',
      };
      const orderBy = SORT_MAP[sort] || SORT_MAP.default;
      ```
  - Di `src/routes/products.js`, teruskan `req.query.minPrice`, `req.query.maxPrice`, dan `req.query.sort`.
- **Verifikasi:** `npm run lint && npm run test:ci`
- **Commit:**
  ```bash
  git add src/services/productService.js src/routes/products.js
  git commit -m "feat(products): add price range filter and safe allowlist sorting"
  ```

### Commit 2 — Pagination Metadata pada `GET /api/products`
- **File:** `src/services/productService.js`, `src/routes/products.js`
- **Detail teknis:**
  - Tambahkan opsi `page` (default `1`) dan `limit` (default `20`, max `50`).
  - Gunakan `LIMIT $x OFFSET $y` dan query `SELECT COUNT(*)::int AS total FROM products ${whereSql}` dengan parameter yang sama.
  - Kembalikan response `{ items, count: items.length, pagination: { page, limit, total, totalPages } }` — tetap jaga field `items` dan `count` agar kompatibel dengan frontend & test lama!
- **Verifikasi:** `npm run lint && npm run test:ci`
- **Commit:**
  ```bash
  git add src/services/productService.js src/routes/products.js
  git commit -m "feat(products): add pagination metadata with bounded limit"
  ```

### Commit 3 — Index Database PostgreSQL untuk Performa Query
- **File:** `src/db/pool.js`
- **Detail teknis:** Tambahkan di akhir `initSchema(pool)`:
  ```sql
  CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
  CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
  ```
- **Verifikasi:** `npm run lint && node -e "require('./src/db/pool')"`
- **Commit:**
  ```bash
  git add src/db/pool.js
  git commit -m "perf(db): add indexes for category filtering and user order lookups"
  ```

### Commit 4 — Endpoint Pembatalan Order (`POST /api/orders/:id/cancel`) + Pengembalian Stok
- **File:** `src/services/orderService.js`, `src/routes/orders.js`
- **Detail teknis:**
  - Di `orderService.js`, tambahkan `cancelOrder(rawOrderId, userId, isAdmin)`:
    - Jalankan dalam transaksi (`BEGIN` → `SELECT ... FOR UPDATE` → cek ownership / status harus `paid` → ubah status ke `cancelled` → kembalikan stok tiap `order_items` ke tabel `products` → `COMMIT`).
    - Jika gagal/status bukan `paid`, throw `AppError(409, ...)` dan `ROLLBACK`.
  - Di `routes/orders.js`, daftarkan `router.post('/:id/cancel', ...)`.
- **Verifikasi:** `npm run lint && npm run test:ci`
- **Commit:**
  ```bash
  git add src/services/orderService.js src/routes/orders.js
  git commit -m "feat(orders): add transactional order cancellation with stock restoration"
  ```

### Commit 5 — Endpoint `/ready` & Listener Error Pool PostgreSQL
- **File:** `src/routes/health.js`, `src/server.js`
- **Detail teknis:**
  - Di `src/routes/health.js`, tambahkan `GET /ready` yang mengecek `SELECT 1` dan mengembalikan `{ ready: true }` (200) atau `{ ready: false }` (503).
  - Di `src/server.js`, tambahkan:
    ```js
    pool.on('error', (err) => {
      logger.error('Unexpected idle PostgreSQL client error', { error: err.message });
    });
    ```
- **Verifikasi:** `npm run lint && npm run test:ci && npm run build`
- **Commit:**
  ```bash
  git add src/routes/health.js src/server.js
  git commit -m "feat(health): add /ready probe and PostgreSQL pool error logging"
  ```

---

## Push & Pull Request ke `develop`

```bash
git push -u origin feature/backend-enhancements
gh pr create --base develop --head feature/backend-enhancements --title "feat(backend): product filtering, pagination, DB indexes, and cancel order"
```

---

## Persiapan Tanya Jawab Individual (Bobot 20%)
1. **Kenapa sorting di `productService.js` memakai `SORT_MAP` allowlist?** → Karena `ORDER BY` tidak bisa diparameterkan dengan `$1`; allowlist mencegah SQL injection.
2. **Kenapa checkout & cancel order memakai `BEGIN ... FOR UPDATE ... COMMIT/ROLLBACK`?** → Mencegah *race condition* stok menjadi minus saat dua user checkout bersamaan.
3. **Apa beda `/health` dan `/ready`?** → `/health` (liveness) cek proses aplikasi + status umum, `/ready` memastikan dependency (PostgreSQL) siap menerima traffic.

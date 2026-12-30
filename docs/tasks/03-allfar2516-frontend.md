# Tugas Teknis #3 — `Allfar2516` (Frontend UI/UX Engineer)

- **Komponen UAS:** Objek Aplikasi E-Commerce (Storefront Web)
- **Branch kerja:** `feature/storefront-ux`
- **File fokus:** `public/index.html`, `public/styles.css`, `public/app.js`

---

## 0. Setup Awal

```bash
git clone https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git
cd nutech-kelompok9-ecommerce
git config --local user.name "All_Far"
git config --local user.email "EMAIL_GITHUB_TERVERIFIKASI_KAMU"

git checkout develop
git pull origin develop
git checkout -b feature/storefront-ux
npm install
```

> **Catatan keamanan:** Semua data dinamis dari API yang dirender ke HTML di `public/app.js` **WAJIB** dibungkus `escapeHtml(...)` agar bebas DOM XSS. Jangan pakai inline `<script>` atau CDN luar karena CSP aplikasi ketat.

---

## 5 Commit Bermakna (Kerjakan Berurutan)

### Commit 1 — Kontrol Sorting & Filter Harga di Toolbar Katalog
- **File:** `public/index.html`, `public/styles.css`, `public/app.js`
- **Detail teknis:**
  - Di `public/index.html` bagian `.toolbar`, tambahkan `<select id="sort-select">` (`default`, `price_asc`, `price_desc`, `newest`) serta input angka kecil `min-price` & `max-price`.
  - Di `public/app.js`, simpan di `state`, kirim sebagai query param (`sort`, `minPrice`, `maxPrice`) di `loadProducts()`.
  - Beri styling konsisten dengan tema dark glassmorphism di `public/styles.css`.
- **Verifikasi:** `npm run lint && npm run build`
- **Commit:**
  ```bash
  git add public/index.html public/styles.css public/app.js
  git commit -m "feat(ui): add sort selector and price range filter controls"
  ```

### Commit 2 — Modal Detail Produk + Badge Status Stok
- **File:** `public/index.html`, `public/styles.css`, `public/app.js`
- **Detail teknis:**
  - Tambahkan `<div class="modal hidden" id="product-modal">` menampilkan gambar, SKU, kategori, deskripsi lengkap, harga, badge stok (`Tersedia` hijau, `Menipis ≤ 5` kuning, `Habis` merah), dan tombol *Tambah ke Keranjang*.
  - Gunakan event delegation pada `#product-grid` untuk membuka modal saat judul/gambar kartu diklik.
- **Verifikasi:** `npm run lint`
- **Commit:**
  ```bash
  git add public/index.html public/styles.css public/app.js
  git commit -m "feat(ui): add product detail modal with stock availability badges"
  ```

### Commit 3 — Loading Skeleton & Tombol Retry saat API Gagal
- **File:** `public/styles.css`, `public/app.js`
- **Detail teknis:**
  - Buat fungsi `renderLoadingSkeleton(count = 6)` yang menampilkan kartu placeholder dengan animasi shimmer CSS `@keyframes`.
  - Jika `loadProducts()` gagal, tampilkan pesan error + tombol `<button id="retry-products-btn">Coba Lagi</button>` alih-alih teks statis.
- **Verifikasi:** `npm run lint`
- **Commit:**
  ```bash
  git add public/styles.css public/app.js
  git commit -m "feat(ui): add catalog loading skeleton and error retry action"
  ```

### Commit 4 — Aksesibilitas Keyboard (`Escape` & `:focus-visible`)
- **File:** `public/app.js`, `public/styles.css`
- **Detail teknis:**
  - Tambahkan listener `document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllOverlays(); });`.
  - Tambahkan style `:focus-visible` yang jelas (outline biru `#4f8cff`) pada semua `.btn`, `.chip`, `.qty-btn`, dan input form.
  - Pastikan semua tombol icon memiliki `aria-label`.
- **Verifikasi:** `npm run lint`
- **Commit:**
  ```bash
  git add public/app.js public/styles.css
  git commit -m "feat(ui): add Escape key modal dismissal and keyboard focus outlines"
  ```

### Commit 5 — Validasi Alamat Checkout Inline & Responsif Mobile (≤640px)
- **File:** `public/index.html`, `public/styles.css`, `public/app.js`
- **Detail teknis:**
  - Di checkout handler, validasi alamat minimal 10 karakter **sebelum** menembak `POST /api/orders` dan tampilkan pesan error inline di bawah `<textarea id="shipping-address">`.
  - Tambahkan `@media (max-width: 640px)` di `public/styles.css` agar `.hero`, `.topbar-inner`, `.toolbar`, dan `.product-grid` rapi di layar HP.
- **Verifikasi:** `npm run lint && npm run test:ci && npm run build`
- **Commit:**
  ```bash
  git add public/index.html public/styles.css public/app.js
  git commit -m "feat(ui): add inline checkout validation and mobile responsive styles"
  ```

---

## Push & Pull Request ke `develop`

```bash
git push -u origin feature/storefront-ux
gh pr create --base develop --head feature/storefront-ux --title "feat(ui): catalog filters, detail modal, loading states, and mobile UX"
```

---

## Persiapan Tanya Jawab Individual (Bobot 20%)
1. **Bagaimana frontend mencegah XSS saat menampilkan nama/deskripsi produk?** → Setiap value dinamis melewati `escapeHtml()` sebelum dimasukkan ke template literal `innerHTML`, ditambah header CSP dari `helmet`.
2. **Kenapa semua SVG produk disimpan lokal di `public/images/`?** → Tidak bergantung CDN eksternal, cepat dimuat saat demo offline, dan lolos CSP `img-src 'self' data:`.
3. **Kenapa tidak memakai framework SPA berat?** → Menjaga image Docker tetap kecil dan build time CI/CD sangat cepat tanpa bundler tambahan.

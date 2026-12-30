# Tugas Teknis #4 — `azisyahrijal8-dot` (QA & Automated Testing Engineer)

- **Komponen UAS:** b) CI — Unit Test & Code Coverage Gate (≥70%)
- **Branch kerja:** `feature/qa-test-coverage`
- **File fokus:** `tests/services.test.js`, `tests/app.test.js`, `tests/middleware.test.js`, `scripts/lint.js`, `package.json`

---

## 0. Setup Awal

```bash
git clone https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git
cd nutech-kelompok9-ecommerce
git config --local user.name "Azi Syahrijal"
git config --local user.email "EMAIL_GITHUB_TERVERIFIKASI_KAMU"

git checkout develop
git pull origin develop
git checkout -b feature/qa-test-coverage
npm install
npm run test:ci
```

---

## 5 Commit Bermakna (Kerjakan Berurutan)

### Commit 1 — Test Boundary Autentikasi (`authService`)
- **File:** `tests/services.test.js`
- **Detail teknis:** Tambahkan test case:
  - Nama tepat 1 char (400), 121 char (400), 2 char (valid).
  - Email uppercase dinormalisasi ke lowercase.
  - Password tepat 7 char (400) vs 8 char (valid).
  - Email kosong / whitespace-only pada `login`.
- **Verifikasi:** `npx jest tests/services.test.js --coverage`
- **Commit:**
  ```bash
  git add tests/services.test.js
  git commit -m "test(auth): add boundary validation tests for register and login"
  ```

### Commit 2 — Test Rollback & Release Client Saat Checkout Error
- **File:** `tests/services.test.js`
- **Detail teknis:** Tambahkan test di `describe('services/orderService')`:
  - Simulasikan `INSERT INTO orders` melempar `new Error('DB write error')`.
  - Pastikan query `ROLLBACK` dipanggil **dan** `client.release()` tetap dipanggil (`toHaveBeenCalledTimes(1)`).
  - Pastikan `metrics.ordersTotal.inc` **tidak** dipanggil saat transaksi gagal.
- **Verifikasi:** `npx jest tests/services.test.js`
- **Commit:**
  ```bash
  git add tests/services.test.js
  git commit -m "test(orders): verify transaction rollback and client release on DB error"
  ```

### Commit 3 — Tutup Error Branch di Semua Router (`auth`, `products`, `orders`)
- **File:** `tests/app.test.js`
- **Detail teknis:**
  - Cek baris uncovered dari output `npm run test:ci` pada `src/routes/{auth,products,orders}.js`.
  - Tambahkan test Supertest yang memicu `next(err)` pada setiap endpoint (mis. register password pendek, login salah, get product ID invalid `abc`, update kosong, order alamat pendek).
- **Verifikasi:** `npm run test:ci` (target: line & branch coverage `src/routes/` naik ke ≥90%!)
- **Commit:**
  ```bash
  git add tests/app.test.js
  git commit -m "test(routes): cover error-forwarding branches across API routers"
  ```

### Commit 4 — File Test Khusus Middleware (`tests/middleware.test.js`)
- **File baru:** `tests/middleware.test.js`
- **Detail teknis:** Uji langsung modul `src/middleware/errorHandler.js` dan `src/middleware/security.js`:
  - `errorHandler` di mode `development` menyertakan `detail`, di `production` menyembunyikannya.
  - `requireAuth` menolak header tanpa `Bearer ` atau `"Bearer   "`.
  - `requireAdmin` menolak `req.user` undefined atau role `customer`.
  - `createRateLimiter` melewati `/health` dan `/metrics` tanpa terhitung kuota.
- **Verifikasi:** `npm run test:ci`
- **Commit:**
  ```bash
  git add tests/middleware.test.js
  git commit -m "test(middleware): add unit tests for errorHandler, auth, and rate limiter"
  ```

### Commit 5 — Perkuat `scripts/lint.js` (Deteksi Anti-Pattern Keamanan)
- **File:** `scripts/lint.js`
- **Detail teknis:** Setelah `node --check`, tambahkan pengecekan regex sederhana pada file di `src/`:
  - Tolak penggunaan `eval(` atau `new Function(`.
  - Peringatkan/tolak `console.log(` di `src/` (wajib memakai `logger` JSON terstruktur).
- **Verifikasi:** `npm run lint && npm run test:ci`
- **Commit:**
  ```bash
  git add scripts/lint.js
  git commit -m "chore(lint): add static checks blocking eval and raw console.log in src"
  ```

---

## Push & Pull Request ke `develop`

```bash
git push -u origin feature/qa-test-coverage
gh pr create --base develop --head feature/qa-test-coverage --title "test(qa): expand coverage, middleware tests, and static lint checks"
```

---

## Persiapan Tanya Jawab Individual (Bobot 20%)
1. **Bagaimana Jest memaksa pipeline gagal jika coverage < 70%?** → Melalui `jest.coverageThreshold.global` di `package.json` (`branches`, `functions`, `lines`, `statements` = `70`). Exit code non-zero otomatis menggagalkan Jenkins dan GitHub Actions.
2. **Kenapa memakai mock `pool` di unit test?** → Agar test cepat, deterministik, tidak bergantung database hidup, serta bisa mensimulasikan kegagalan DB/rollback secara tepat.
3. **Apa fungsi `coverage/lcov.info`?** → Format laporan coverage standar yang dibaca oleh SonarQube (`sonar.javascript.lcov.reportPaths`).

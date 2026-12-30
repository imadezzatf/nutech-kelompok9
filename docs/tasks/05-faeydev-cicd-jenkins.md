# Tugas Teknis #5 — `FaeyDev` (CI/CD Jenkins & GitHub Actions Engineer)

- **Komponen UAS:** b) CI dengan Jenkins & d) CD + Production Gate + Auto Rollback
- **Branch kerja:** `feature/cicd-hardening`
- **File fokus:** `Jenkinsfile`, `.github/workflows/ci.yml`, `scripts/build.js`, `src/routes/health.js`

---

## 0. Setup Awal

```bash
git clone https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git
cd nutech-kelompok9-ecommerce
git config --local user.name "FaeyDev"
git config --local user.email "EMAIL_GITHUB_TERVERIFIKASI_KAMU"

git checkout develop
git pull origin develop
git checkout -b feature/cicd-hardening
```

---

## 5 Commit Bermakna (Kerjakan Berurutan)

### Commit 1 — Parameter Build di `Jenkinsfile` (Mudah untuk Demo Live)
- **File:** `Jenkinsfile`
- **Detail teknis:** Tambahkan blok `parameters {}` di bawah `options {}`:
  ```groovy
  parameters {
      booleanParam(name: 'FORCE_DEPLOY', defaultValue: false, description: 'Izinkan deploy staging di luar branch develop/main')
      string(name: 'APP_VERSION_OVERRIDE', defaultValue: '', description: 'Kosongkan untuk memakai BUILD_NUMBER')
      booleanParam(name: 'SIMULATE_HEALTH_FAIL', defaultValue: false, description: 'Simulasi kegagalan health check untuk demo rollback')
  }
  ```
  Sesuaikan `APP_VERSION` agar memakai `params.APP_VERSION_OVERRIDE ?: env.BUILD_NUMBER ?: '1.0.0'`.
- **Commit:**
  ```bash
  git add Jenkinsfile
  git commit -m "ci(jenkins): add build parameters for staging deploy and rollback demo"
  ```

### Commit 2 — Arsipkan Artifact Coverage & Build Metadata Secara Rapi
- **File:** `Jenkinsfile`
- **Detail teknis:** Di `stage('Archive Artifact')`, simpan juga `coverage/lcov.info` dan `dist/build-meta.json`, serta cetak ringkasan status pipeline di blok `post { always }` (`currentBuild.currentResult`, branch, durationString).
- **Commit:**
  ```bash
  git add Jenkinsfile
  git commit -m "ci(jenkins): archive lcov report, build metadata, and build summary"
  ```

### Commit 3 — Smoke Test API Setelah Deploy Production
- **File:** `Jenkinsfile`
- **Detail teknis:** Di `stage('Deploy Production')`, setelah `/health` mengembalikan HTTP `200`, tambahkan smoke test `GET /api/products` yang memverifikasi HTTP `200` dan berisi `"items"`. Jika gagal, set `env.PROD_DEPLOY_FAILED = 'true'` agar `stage('Rollback')` otomatis aktif!
- **Commit:**
  ```bash
  git add Jenkinsfile
  git commit -m "ci(jenkins): add post-deploy /api/products smoke test before finalizing release"
  ```

### Commit 4 — Concurrency Control & Trivy Summary di GitHub Actions
- **File:** `.github/workflows/ci.yml`
- **Detail teknis:** Tambahkan di level root workflow:
  ```yaml
  concurrency:
    group: ${{ github.workflow }}-${{ github.ref }}
    cancel-in-progress: true
  ```
  Dan pada job `docker-build-and-scan`, tulis output Trivy table ke `trivy-report.txt` lalu upload memakai `actions/upload-artifact@v4`.
- **Verifikasi:** Validasi YAML dengan Python/online linter atau saat push ke PR.
- **Commit:**
  ```bash
  git add .github/workflows/ci.yml
  git commit -m "ci(github): add workflow concurrency control and upload Trivy report"
  ```

### Commit 5 — Tambahkan Commit SHA ke Artifact `dist/build-meta.json`
- **File:** `scripts/build.js`
- **Detail teknis:** Di `build()`, ambil short commit SHA secara aman (fallback `'unknown'` jika `.git` tidak tersedia di dalam Docker stage `builder`):
  ```js
  const { execSync } = require('node:child_process');
  function getCommitSha() {
    if (process.env.GIT_COMMIT) return process.env.GIT_COMMIT.slice(0, 12);
    try {
      return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      return 'unknown';
    }
  }
  ```
  Sertakan `commit: getCommitSha()` di objek `buildMeta`.
- **Verifikasi:** `npm run lint && npm run build && cat dist/build-meta.json`
- **Commit:**
  ```bash
  git add scripts/build.js
  git commit -m "build(scripts): embed git commit SHA into dist/build-meta.json"
  ```

---

## Push & Pull Request ke `develop`

```bash
git push -u origin feature/cicd-hardening
gh pr create --base develop --head feature/cicd-hardening --title "ci: Jenkins parameters, smoke test, concurrency, and build metadata"
```

---

## Tugas Demo / Jenkins UI (Non-Commit)
1. Siapkan credentials Jenkins (`sonarqube-token`, `ansible-vault-pass`, `discord-webhook-url`).
2. Pastikan job Multibranch Pipeline terhubung ke webhook GitHub (via `smee`) dan ambil screenshot Stage View hijau + simulasi gagal untuk laporan PDF.

---

## Persiapan Tanya Jawab Individual (Bobot 20%)
1. **Jelaskan 10 stage di `Jenkinsfile` secara berurutan.** → Checkout → Build → Unit Test (≥70%) → SAST SonarQube → Archive Artifact → Deploy Staging → Health Check Staging (3× / 30s) → Production Gate (`input`) → Deploy Production → Rollback otomatis.
2. **Bagaimana mekanisme rollback bekerja?** → Versi stabil sebelumnya disimpan di `.prev_prod_version`; jika deploy atau health/smoke test gagal (`PROD_DEPLOY_FAILED == 'true'`), `stage('Rollback')` otomatis memanggil `ansible-playbook deploy.yml` dengan `app_version=${PREV_PROD_VERSION}`.
3. **Kenapa setiap stage punya `post { failure }`?** → Untuk pencatatan error spesifik per tahap dan integrasi notifikasi agar troubleshooting cepat.

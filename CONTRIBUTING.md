# Panduan Kontribusi Tim — NuTech Digital E-Commerce (Kelompok 9)

Dokumen ini mengatur alur kerja kolaborasi **GitFlow**, pembagian tugas teknis untuk **9 anggota**, rekomendasi **minimal 5 meaningful commits per anggota** berdasarkan source code yang sudah ada di repository ini, serta panduan **commit dengan identitas GitHub masing-masing** dan **Pull Request ke branch `develop`**.

> **Prinsip Integritas (Wajib Dipatuhi):**
> - **DILARANG** membuat commit palsu, kosong, atau hanya ubah spasi/komentar sepele untuk mengejar kuota commit.
> - **DILARANG** mengubah author commit lama (`git commit --amend --author`, `git rebase`, `git filter-branch`) atau mengatasnamakan anggota lain.
> - **DILARANG** melakukan *force push* (`git push --force`) atau *direct push* ke branch `main` dan `develop`.
> - Setiap anggota **WAJIB** melakukan perubahan nyata, menguji perubahannya sendiri, lalu melakukan commit menggunakan **identitas akun GitHub miliknya sendiri**.
> - Syarat UAS: **minimal 5 commit bermakna (bukan merge commit)** per anggota, terverifikasi pada riwayat Git dan kontributor GitHub.

---

## 1. Alur Kerja GitFlow

```mermaid
flowchart LR
    M["main\n(production-ready)"]
    D["develop\n(integration)"]
    F["feature/<anggota>-<topik>\n(fitur / perbaikan teknis)"]
    H["hotfix/<topik>\n(perbaikan darurat prod)"]

    D -->|branch off| F
    F -->|Pull Request + 1 Review + CI Hijau| D
    D -->|Release PR + 1 Review + CI Hijau| M
    M -->|branch off| H
    H -->|PR + Review| M
    H -->|back-merge PR| D
```

### Aturan Branch
| Branch | Fungsi | Direct Push | Syarat Merge |
|---|---|---|---|
| `main` | Kode siap produksi (release & demo) | Dilarang | PR dari `develop` atau `hotfix/*`, min. 1 reviewer, semua CI check hijau |
| `develop` | Branch integrasi harian tim | Dilarang | PR dari `feature/*` atau `hotfix/*`, min. 1 reviewer, semua CI check hijau |
| `feature/*` | Pengembangan fitur/konfigurasi baru dari `develop` | Boleh (oleh pemilik branch) | Di-merge ke `develop` via PR |
| `hotfix/*` | Perbaikan bug darurat dari `main` | Boleh (oleh pemilik branch) | Di-merge ke `main` dan `develop` via PR |

### Konvensi Penamaan Branch
- Fitur/pengembangan: `feature/<topik-singkat>`  
  Contoh: `feature/product-pagination`, `feature/kibana-alert-docs`
- Perbaikan bug non-darurat: `feature/fix-<topik-singkat>` atau `fix/<topik-singkat>`
- Hotfix produksi: `hotfix/<topik-singkat>`

### Konvensi Commit Message (Conventional Commits)
Gunakan format: `<type>(<scope>): <ringkasan singkat imperatif>`

| Type | Penggunaan |
|---|---|
| `feat` | Menambah fitur baru pada aplikasi, monitoring, atau pipeline |
| `fix` | Memperbaiki bug, konfigurasi error, atau celah keamanan |
| `test` | Menambah/memperbaiki unit test atau integration test |
| `ci` | Perubahan pada `Jenkinsfile`, `.github/workflows/ci.yml`, atau `sonar-project.properties` |
| `build` | Perubahan pada `Dockerfile`, `docker-compose*.yml`, `nginx/`, atau `package.json` |
| `refactor` | Merapikan struktur kode tanpa mengubah perilaku eksternal |
| `perf` | Peningkatan performa query, caching, atau resource container |
| `docs` | Perubahan dokumentasi teknis (`README.md`, `docs/`, `CONTRIBUTING.md`) |

Contoh yang baik:
- `feat(products): add price range filter and pagination query params`
- `test(orders): add edge-case tests for concurrent stock depletion`
- `fix(nginx): restrict /metrics endpoint to internal Docker subnets`

---

## 2. Konfigurasi Identitas GitHub Masing-Masing (Wajib Sebelum Commit)

Setiap anggota **wajib** memastikan commit tercatat atas nama dan email GitHub yang terverifikasi (agar muncul di tab **Contributors** GitHub dan hitungan commit UAS).

### Langkah 1 — Clone Repository & Cek Identitas
```bash
git clone https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git
cd nutech-kelompok9-ecommerce
```

### Langkah 2 — Set Identitas Lokal Repository (Per Anggota)
Gunakan **email yang terdaftar di akun GitHub Anda**, atau email noreply resmi GitHub (cek di **GitHub → Settings → Emails**, format: `ID+username@users.noreply.github.com`):

```bash
git config --local user.name "Nama Lengkap Anda"
git config --local user.email "email-terverifikasi-github-anda@example.com"
```

### Langkah 3 — Verifikasi Sebelum Commit Pertama
```bash
git config --local user.name
git config --local user.email
```

### Langkah 4 — Verifikasi Jumlah Commit Bermakna per Anggota (Bukan Merge Commit)
```bash
# Lihat semua commit non-merge beserta author
git log develop --no-merges --pretty=format:"%h | %ad | %an <%ae> | %s" --date=short

# Hitung jumlah commit non-merge per author
git shortlog -sn --no-merges develop
```

> **Catatan:** Jangan pernah menjalankan perintah dengan `git -c user.name=...` untuk orang lain atau menggunakan token/laptop anggota lain tanpa berganti identitas.

---

## 3. Pembagian Tugas Teknis (9 Anggota Kelompok)

## 3. Pembagian Tugas Teknis (9 Anggota Kelompok)

## 3. Pembagian Tugas Teknis (9 Anggota Kelompok)

> Detail langkah kerja masing-masing anggota tersedia di [docs/tasks/README.md](docs/tasks/README.md).

| No | Nama Lengkap | NIM | GitHub Username | Peran Teknis | Komponen UAS | Fokus File Utama |
|---|---|---|---|---|---|---|
| **1** | Imad Ezzat Fanany | 0110225137 | `@imadezzatf` | Repository Lead & GitFlow Governance | a) Repository & Version Control | `CONTRIBUTING.md`, `README.md`, `.gitignore`, `.github/` |
| **2** | Akmal Aditya Lokananta | 0110225115 | `@akmaladitya615-lab` | Backend API & Database Engineer | Objek Aplikasi (Node.js + PostgreSQL) | `src/db/pool.js`, `src/services/productService.js`, `src/services/orderService.js`, `src/routes/products.js`, `src/routes/orders.js`, `src/server.js` |
| **3** | Alfaris Bahtiar | 0110225077 | `@Allfar2516` | Frontend UI/UX Engineer | Objek Aplikasi (Storefront Web) | `public/index.html`, `public/styles.css`, `public/app.js`, `public/images/*.svg` |
| **4** | Azi Syahrijal | 0110225128 | `@azisyahrijal8-dot` | QA & Automated Testing Engineer | b) Unit Test & Coverage (≥70%) | `tests/app.test.js`, `tests/config.test.js`, `tests/services.test.js`, `scripts/lint.js`, `package.json` |
| **5** | Freeze AD Kaban | 0110225124 | `@FaeyDev` | CI/CD Jenkins & GitHub Actions Engineer | b) CI & d) CD + Rollback | `Jenkinsfile`, `.github/workflows/ci.yml`, `scripts/build.js` |
| **6** | Tengku Erlangga Athallah | 0110225136 | `@Linomoney` | DevSecOps & SAST Engineer | b) SonarQube & Keamanan Aplikasi | `sonar-project.properties`, `src/middleware/security.js`, `src/middleware/errorHandler.js`, `src/services/authService.js`, `docs/SECURITY_REPORT.md` |
| **7** | Maulana Abdul Aziz | 0110225107 | `@maulanaabdulaziz` | Configuration Management (Ansible & Vault) Engineer | c) Ansible Playbooks & Vault | `ansible/ansible.cfg`, `ansible/provision.yml`, `ansible/deploy.yml`, `ansible/inventory/`, `ansible/group_vars/`, `ansible/host_vars/` |
| **8** | Muhammad Raihan Avandi | 0110225139 | `@raihanavandi25-pixel` | Containerization & Reverse Proxy Engineer | e) Docker Multi-Stage & Compose | `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `docker-compose.monitoring.yml`, `nginx/nginx.conf` |
| **9** | Rifki Mujahidin Al-Ghazali | 0110225054 | `@rifkimujahidina-creator` | Observability & Logging Engineer | f) Prometheus/Grafana & g) ELK | `src/metrics/prometheus.js`, `src/config/logger.js`, `monitoring/`, `elk/`, `docker-compose.elk.yml`, `docs/DEMO_GUIDE.md` |

---

## 4. Rekomendasi Minimal 5 Commit Bermakna per Anggota

Setiap daftar di bawah dirancang dari **source code dan konfigurasi nyata** yang saat ini sudah ada di repository. Ganti `<nama>` dengan panggilan/inisial Anda pada nama branch bila perlu.

### Anggota 1 — Repository Lead & GitFlow Governance
Branch: `feature/repo-governance`
1. `docs(repo): add team contribution guidelines and GitFlow workflow`  
   File: `CONTRIBUTING.md` — tambahkan/lengkapi dokumen panduan ini beserta tabel nama, NIM, dan username GitHub resmi kelompok.
2. `docs(github): add pull request template with DevSecOps checklist`  
   File baru: `.github/pull_request_template.md` — template PR dengan checklist test, SonarQube, tidak ada secret, dan bukti verifikasi.
3. `docs(github): add CODEOWNERS mapping for all 9 technical areas`  
   File baru: `.github/CODEOWNERS` — petakan ownership direktori (`src/`, `public/`, `tests/`, `ansible/`, `monitoring/`, `elk/`, `Jenkinsfile`) ke username GitHub masing-masing anggota.
4. `chore(gitignore): harden ignore rules for local dumps, reports, and temp backups`  
   File: `.gitignore` — tambahkan pola file berisiko (`*.sql.gz`, `*.bak`, `*.swp`, `.env.local.*`, `trivy-report.*`, `sonar-report.*`).
5. `docs(readme): add team matrix, branch protection summary, and badges`  
   File: `README.md` — tambahkan tabel anggota/NIM/tanggung jawab, status badge GitHub Actions CI, dan ringkasan aturan branch protection.

### Anggota 2 — Backend API & Database Engineer
Branch: `feature/backend-enhancements`
1. `feat(products): add sorting and price range filter parameters`  
   File: `src/services/productService.js`, `src/routes/products.js` — dukung query `minPrice`, `maxPrice`, dan `sort` (`price_asc`, `price_desc`, `newest`) memakai allowlist kolom yang aman dari SQL injection.
2. `feat(products): add pagination metadata (page, limit, totalPages)`  
   File: `src/services/productService.js`, `src/routes/products.js` — tambahkan query `page` dan `limit` dengan batas maksimum (mis. 50) serta hitung total item.
3. `feat(db): add database indexes for product search and user order history`  
   File: `src/db/pool.js` — tambahkan `CREATE INDEX IF NOT EXISTS` pada `products(category)`, `orders(user_id, created_at DESC)`, dan `order_items(order_id)`.
4. `feat(orders): add order cancellation endpoint with stock restoration`  
   File: `src/services/orderService.js`, `src/routes/orders.js` — tambahkan `POST /api/orders/:id/cancel` dalam transaksi DB yang mengembalikan stok produk dan menolak pembatalan bila status sudah `cancelled`.
5. `feat(health): add readiness details and graceful pool error listener`  
   File: `src/routes/health.js`, `src/server.js` — tambahkan listener `pool.on('error', ...)` agar error idle client tercatat ke structured JSON logger dan tambahkan endpoint `/ready` terpisah dari `/health`.

### Anggota 3 — Frontend UI/UX Engineer
Branch: `feature/storefront-ux`
1. `feat(ui): add sort dropdown and min/max price filter controls`  
   File: `public/index.html`, `public/app.js`, `public/styles.css` — hubungkan UI filter harga & urutan produk ke query API backend.
2. `feat(ui): add product detail modal with SKU and stock indicator`  
   File: `public/index.html`, `public/app.js`, `public/styles.css` — tambahkan modal detail produk saat kartu diklik lengkap dengan badge stok (`Tersedia`, `Menipis`, `Habis`), tetap aman memakai `escapeHtml()`.
3. `feat(ui): add clear empty-state, loading skeleton, and retry button`  
   File: `public/app.js`, `public/styles.css` — tampilkan state loading saat mengambil katalog dan tombol *Coba Lagi* jika API sementara gagal.
4. `feat(ui): add accessible keyboard navigation and Escape key modal close`  
   File: `public/app.js`, `public/styles.css` — tutup drawer/modal dengan tombol `Escape`, perbaiki `:focus-visible`, dan kontras tombol untuk aksesibilitas.
5. `feat(ui): refine mobile responsive layout and cart subtotal feedback`  
   File: `public/styles.css`, `public/index.html`, `public/app.js` — optimalkan tampilan layar ≤ 640px serta validasi inline alamat pengiriman minimal 10 karakter sebelum submit checkout.

### Anggota 4 — QA & Automated Testing Engineer
Branch: `feature/qa-test-coverage`
1. `test(services): add boundary tests for auth registration and invalid tokens`  
   File: `tests/services.test.js` — uji variasi email tidak valid, batas panjang nama (1, 2, 120, 121 karakter), dan kegagalan verifikasi JWT kedaluwarsa.
2. `test(orders): add rollback and duplicate-item aggregation edge-case tests`  
   File: `tests/services.test.js` — verifikasi `ROLLBACK` selalu dipanggil dan `client.release()` tetap dieksekusi bila terjadi error DB di tengah checkout.
3. `test(routes): cover error forwarding branches in auth, product, and order routers`  
   File: `tests/app.test.js` — tutup baris catch branch yang belum tercover pada `src/routes/auth.js`, `src/routes/products.js`, dan `src/routes/orders.js`.
4. `test(middleware): add dedicated unit tests for errorHandler and rateLimiter`  
   File baru: `tests/middleware.test.js` — uji `AppError`, 500 masking di `production` vs `development`, bypass `/health` & `/metrics` pada rate limiter, dan reset jendela waktu.
5. `chore(lint): add static anti-pattern checks for hardcoded secrets and console.log`  
   File: `scripts/lint.js`, `package.json` — perluas pengecekan `npm run lint` agar mendeteksi `console.log` di `src/` atau penggunaan fungsi berbahaya (`eval(`, `new Function`).

### Anggota 5 — CI/CD Jenkins & GitHub Actions Engineer
Branch: `feature/cicd-hardening`
1. `ci(jenkins): add parameterized build options for environment and skip-gate demo`  
   File: `Jenkinsfile` — tambahkan blok `parameters {}` (`FORCE_DEPLOY`, `DEPLOY_TARGET`, `APP_VERSION_OVERRIDE`) agar demo staging/rollback mudah dijalankan dari UI Jenkins.
2. `ci(jenkins): publish JUnit test report and coverage artifacts`  
   File: `Jenkinsfile`, `package.json` — konfigurasikan arsip hasil test serta tampilkan ringkasan status setiap stage di `post { always }` tanpa memutus alur `failure`.
3. `ci(jenkins): add smoke test verification after production deploy`  
   File: `Jenkinsfile` — perluas validasi pasca-deploy dengan pengecekan `/health` **dan** `GET /api/products` (HTTP 200 & JSON valid) sebelum menandai rilis sukses.
4. `ci(github): add workflow concurrency control and fail-on-critical Trivy gate docs`  
   File: `.github/workflows/ci.yml` — tambahkan `concurrency` per branch untuk membatalkan run duplikat dan upload hasil Trivy sebagai artifact/summary.
5. `build(scripts): include git commit SHA and build mode in dist/build-meta.json`  
   File: `scripts/build.js`, `src/routes/health.js` — sertakan metadata versi/commit pada hasil build agar mudah melacak rilis yang sedang berjalan di `/health`.

### Anggota 6 — DevSecOps & SAST Engineer
Branch: `feature/devsecops-hardening`
1. `fix(security): harden CORS origin parsing and rate-limiter key handling`  
   File: `src/app.js`, `src/middleware/security.js`, `src/config/env.js` — dukung daftar origin terpisah koma (`CORS_ORIGIN`) alih-alih wildcard `*` di production dan bersihkan bucket map rate limiter yang sudah kedaluwarsa (cegah memory leak).
2. `fix(auth): enforce stronger password policy and uniform login error timing`  
   File: `src/services/authService.js` — validasi kompleksitas password (huruf besar/kecil/angka, maks 72 byte bcrypt) dan hindari kebocoran informasi apakah email terdaftar.
3. `ci(sonar): refine sonar-project.properties with duplication and coverage rules`  
   File: `sonar-project.properties` — tambahkan `sonar.cpd.exclusions` yang tepat, `sonar.testExecutionReportPaths` bila diperlukan, dan dokumentasi konfigurasi Quality Gate.
4. `docs(security): document actual SonarQube scan findings and remediation table`  
   File: `docs/SECURITY_REPORT.md` — isi hasil scan aktual dari SonarQube kelompok (0 BLOCKER/CRITICAL, coverage, duplikasi), tabel temuan nyata, dan bukti remediasi sebelum/sesudah.
5. `ci(security): add Trivy config scan stage for Dockerfile and Compose files`  
   File: `.github/workflows/ci.yml` — tambahkan job `trivy fs --scanners misconfig,secret` untuk memeriksa Dockerfile & YAML sebelum deploy.

### Anggota 7 — Configuration Management (Ansible & Vault) Engineer
Branch: `feature/ansible-improvements`
1. `feat(ansible): add preflight check playbook before deployment`  
   File baru: `ansible/preflight.yml` — validasi ketersediaan disk, RAM minimum, Docker daemon, dan konektivitas file Compose sebelum menjalankan `deploy.yml`.
2. `fix(ansible): add backup step for previous .env file and rollback variable support`  
   File: `ansible/deploy.yml` — simpan salinan `.env.<env>.prev` sebelum menimpa versi baru serta dukung parameter `rollback_version` eksplisit.
3. `feat(ansible): add staging and production health check timeout variables`  
   File: `ansible/group_vars/staging/vars.yml`, `ansible/group_vars/production/vars.yml`, `ansible/deploy.yml` — pisahkan `health_check_retries`, `health_check_delay`, dan `log_retention_days` per environment.
4. `feat(ansible): add host-level resource limits for staging-app and prod-app`  
   File: `ansible/host_vars/staging-app.yml`, `ansible/host_vars/prod-app.yml` — definisikan `container_mem_limit`, `container_cpu_limit`, dan `backup_enabled` per host.
5. `docs(ansible): add Ansible Vault rotation and remote SSH onboarding guide`  
   File baru: `ansible/README.md` — dokumentasikan cara `ansible-vault view/edit/rekey`, struktur inventory, dan cara menjalankan `provision.yml` serta `deploy.yml` secara idempotent.

### Anggota 8 — Containerization & Reverse Proxy Engineer
Branch: `feature/docker-nginx-hardening`
1. `build(docker): tighten .dockerignore and add OCI metadata labels`  
   File: `Dockerfile`, `.dockerignore` — tambahkan label OCI (`org.opencontainers.image.title`, `version`, `source`) dan pastikan file sementara tidak masuk build context.
2. `fix(nginx): restrict /metrics access to internal Docker networks and add gzip`  
   File: `nginx/nginx.conf` — batasi akses `/metrics` agar hanya bisa di-scrape dari subnet internal (bukan publik) dan aktifkan kompresi `gzip` untuk aset statis/JSON.
3. `feat(nginx): add proxy request timeout tuning and custom JSON 502/503 error response`  
   File: `nginx/nginx.conf` — tambahkan penanganan error upstream yang rapi agar outage backend tidak menampilkan halaman default Nginx.
4. `build(compose): add memory/CPU resource limits and log rotation config`  
   File: `docker-compose.yml`, `docker-compose.monitoring.yml` — tambahkan `logging` driver `json-file` (`max-size`, `max-file`) dan batas resource `cpus`/`memory` agar disk dan RAM tetap terkendali.
5. `docs(architecture): document multi-stage image size verification and port map`  
   File: `docs/ARCHITECTURE.md` — tambahkan tabel perbandingan ukuran image (`builder` vs `production`), daftar port semua layanan, dan alur network `nutech_net`.

### Anggota 9 — Observability & Logging Engineer (Prometheus, Grafana & ELK)
Branch: `feature/observability-elk`
1. `feat(metrics): add order failure counter and DB health gauge metric`  
   File: `src/metrics/prometheus.js`, `src/routes/health.js`, `src/services/orderService.js` — tambahkan gauge `nutech_db_up` (1/0) dan counter `ecommerce_order_errors_total` untuk deteksi error bisnis lebih cepat.
2. `feat(prometheus): tune alert rules with runbook URLs and severity labels`  
   File: `monitoring/prometheus/alert.rules.yml` — tambahkan anotasi `runbook_url` dan rapikan label severity untuk ke-5 alert rule wajib.
3. `feat(grafana): add business metrics row (orders/min & revenue) to dashboard`  
   File: `monitoring/grafana/provisioning/dashboards/nutech-ecommerce.json` — pertahankan 8 panel wajib dan tambahkan panel bisnis (`ecommerce_orders_total` & `ecommerce_revenue_idr_total`).
4. `fix(elk): refine Logstash Grok pattern for Nginx upstream timing and 4xx/5xx tags`  
   File: `elk/logstash/pipeline/logstash.conf` — ekstrak field `upstream_response_time` (`urt`) dan tambahkan tag `http_error` untuk status ≥ 400 agar query Kibana lebih cepat.
5. `docs(demo): update ELK verification commands and failure alert simulation steps`  
   File: `docs/DEMO_GUIDE.md`, `elk/kibana/alert-rule.json` — lengkapi langkah `GET /_cat/indices?v`, contoh query KQL di Kibana, dan prosedur simulasi alert `ServiceDown` & error log > 10/5m.

---

## 5. Panduan Step-by-Step Pull Request ke Branch `develop`

### Langkah 1 — Pastikan `develop` Lokal Selalu Terbaru
```bash
git checkout develop
git pull origin develop
```

### Langkah 2 — Buat Branch Fitur dari `develop`
```bash
git checkout -b feature/<topik-anda>
```

### Langkah 3 — Kerjakan Perubahan & Verifikasi Lokal
Sebelum commit, pastikan perubahan Anda tidak merusak build, test, atau konfigurasi:
```bash
# Untuk perubahan aplikasi Node.js / test
npm run lint
npm run test:ci
npm run build

# Untuk perubahan Docker Compose
docker compose config --quiet

# Untuk perubahan Ansible
ansible-playbook --syntax-check ansible/provision.yml -i ansible/inventory/staging/hosts.yml --vault-password-file ansible/.vault_pass
```

### Langkah 4 — Stage & Commit (Pastikan Tidak Ada Secret!)
```bash
git status
git diff
git add <file-yang-diubah>
git commit -m "feat(scope): deskripsi perubahan bermakna"
```
> Pastikan file `.env`, `.vault_pass`, token, password, dan folder `node_modules/` **tidak pernah** masuk `git add`.

### Langkah 5 — Push Branch Fitur ke GitHub
```bash
git push -u origin feature/<topik-anda>
```

### Langkah 6 — Buka Pull Request ke `develop`
**Via GitHub Web UI:**
1. Buka https://github.com/imadezzatf/nutech-kelompok9-ecommerce/pulls
2. Klik **New pull request**
3. Pastikan: **base: `develop`** ← **compare: `feature/<topik-anda>`**
4. Isi judul (format Conventional Commit) dan deskripsi:
   - Ringkasan perubahan teknis
   - Daftar file utama yang berubah
   - Bukti pengujian lokal (`npm run test:ci`, `docker compose config`, screenshot, dsb.)
5. Pilih minimal **1 reviewer** dari anggota kelompok lain.

**Via GitHub CLI (`gh`):**
```bash
gh pr create \
  --base develop \
  --head feature/<topik-anda> \
  --title "feat(scope): ringkasan perubahan" \
  --body "### Ringkasan\n- ...\n\n### Verifikasi\n- [x] npm run test:ci lulus\n- [x] Tidak ada secret yang ter-commit"
```

### Langkah 7 — Review, CI Check & Merge
1. Tunggu seluruh status check GitHub Actions CI (**hijau**).
2. Minta minimal **1 reviewer** memeriksa kode/diff dan klik **Approve** (dilarang *self-approve* / *merge* sendiri tanpa review).
3. Setelah disetujui dan CI hijau, klik **Create a merge commit** (jangan squash bila ingin setiap commit anggota tetap tercatat terpisah pada riwayat!).
4. Hapus branch fitur yang sudah di-merge.

> **Penting:** Untuk penilaian UAS yang menghitung **jumlah commit per anggota**, gunakan **Create a merge commit** (bukan *Squash and merge*) saat menggabungkan PR ke `develop` dan `main`, supaya 5+ commit individual setiap anggota tetap utuh dan terlihat jelas pada `git shortlog -sn --no-merges`.

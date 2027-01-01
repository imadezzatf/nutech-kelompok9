# Analisis Keamanan & Remediasi (DevSecOps)

> Catatan: Bagian screenshot hasil scan SonarQube dan tabel temuan aktual **harus diambil setelah scan dijalankan di instance SonarQube kelompok** (`http://localhost:9000`). Dokumen ini mencatat kontrol keamanan dan 3+ remediasi nyata yang telah diterapkan pada kode aplikasi & infrastruktur.

## Kontrol Keamanan & Bukti Remediasi (Minimum 3)

| # | Kategori / Temuan Awal | Risiko | Remediasi yang Diterapkan | Lokasi File |
|---|---|---|---|---|
| 1 | **SQL Injection** (jika memakai string concatenation query) | CRITICAL | Seluruh query PostgreSQL menggunakan *parameterized queries* (`$1, $2, ...`) dan validasi ID numerik ketat (`parsePositiveId`). | `src/services/productService.js`, `src/services/authService.js`, `src/services/orderService.js` |
| 2 | **Cross-Site Scripting (DOM XSS)** | HIGH | Seluruh data dinamis yang dirender ke DOM di-escape menggunakan fungsi `escapeHtml()`, ditambah header CSP ketat dari `helmet`. | `public/app.js`, `src/app.js` |
| 3 | **Hardcoded Secrets & Weak Password Storage** | CRITICAL | Password di-hash menggunakan `bcryptjs` (cost 10), `JWT_SECRET` wajib dari environment di production, dan seluruh credential staging/prod dienkripsi dengan **Ansible Vault (AES256)**. File `.env` dan `.vault_pass` diblokir oleh `.gitignore`. | `src/config/env.js`, `ansible/group_vars/*/vault.yml`, `.gitignore` |
| 4 | **Container Running as Root & Over-privileged Image** | MEDIUM/HIGH | Multi-stage `Dockerfile` membuang devDependencies/tests/scripts di stage `production`, memakai base image `node:22-alpine`, serta berjalan sebagai user non-root (`USER node`). | `Dockerfile` |
| 5 | **Information Leakage pada Error 500 & Missing Security Headers** | MEDIUM | `x-powered-by` dinonaktifkan, `helmet` & rate limiter aktif, serta error handler menyembunyikan detail internal pada `NODE_ENV=production`. | `src/app.js`, `src/middleware/errorHandler.js`, `src/middleware/security.js` |
| 6 | **CORS Wildcard, Rate-Limit Memory Exhaustion, Bcrypt 72-Byte Truncation & IaC Misconfiguration** | MEDIUM/HIGH | Parsing multi-origin `CORS_ORIGIN` via callback, pruning bucket kedaluwarsa saat `buckets.size > 5000` + sweep berkala, validasi password alfanumerik & batas 72 byte UTF-8 bcrypt, serta job CI `iac-misconfig-scan` (Trivy `config`). | `src/config/env.js`, `src/app.js`, `src/middleware/security.js`, `src/services/authService.js`, `.github/workflows/ci.yml` |

## Quality Gate SonarQube Target
- New Bugs (`BLOCKER` / `CRITICAL`): **0**
- Code Coverage: **≥ 70%** (ditegakkan juga oleh Jest `coverageThreshold`)
- Code Duplication: **< 15%**

## Hasil Scan SonarQube Lokal (`http://localhost:9000`)

> Isi angka aktual di bawah setelah menjalankan `sonarsource/sonar-scanner-cli:latest` terhadap instance SonarQube lokal kelompok.

| Metrik | Hasil Scan Aktual | Target Quality Gate | Status |
|---|---|---|---|
| Bugs | *Pending scan lokal* | 0 New `BLOCKER`/`CRITICAL` | - |
| Vulnerabilities | *Pending scan lokal* | 0 New `BLOCKER`/`CRITICAL` | - |
| Security Hotspots | *Pending scan lokal* | Reviewed | - |
| Code Smells | *Pending scan lokal* | Maintainability A | - |
| Coverage (%) | *Pending scan lokal* | ≥ 70% | - |
| Duplication (%) | *Pending scan lokal* | < 15% | - |

### Checklist Bukti Remediasi & Screenshot (untuk Laporan PDF)
- [x] Minimal 3 kerentanan/kontrol keamanan terdokumentasi & terimplementasi (#1–#6 di tabel atas)
- [ ] Screenshot dashboard Quality Gate SonarQube (`docs/screenshots/sonarqube-quality-gate.png`)
- [ ] Screenshot ringkasan Issues & Security Hotspots (`docs/screenshots/sonarqube-issues.png`)
- [ ] Screenshot metrik Coverage & Duplication (`docs/screenshots/sonarqube-coverage.png`)

# Tugas Teknis #6 — `Linomoney` (DevSecOps & SonarQube Engineer)

- **Komponen UAS:** b) SAST SonarQube & Keamanan Aplikasi
- **Branch kerja:** `feature/devsecops-hardening`
- **File fokus:** `src/middleware/security.js`, `src/services/authService.js`, `sonar-project.properties`, `.github/workflows/ci.yml`, `docs/SECURITY_REPORT.md`

---

## 0. Setup Awal

```bash
git clone https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git
cd nutech-kelompok9-ecommerce
git config --local user.name "Linomoney"
git config --local user.email "EMAIL_GITHUB_TERVERIFIKASI_KAMU"

git checkout develop
git pull origin develop
git checkout -b feature/devsecops-hardening
npm install
```

---

## 5 Commit Bermakna (Kerjakan Berurutan)

### Commit 1 — Multi-Origin CORS & Pembersihan Bucket Rate Limiter
- **File:** `src/config/env.js`, `src/middleware/security.js`, `src/app.js`
- **Detail teknis:**
  - Di `src/app.js`, parse `config.corsOrigin` menjadi array jika berisi koma (mis. `http://localhost:8080,http://localhost:8085`).
  - Di `createRateLimiter` (`src/middleware/security.js`), tambahkan pembersihan entry `buckets` yang sudah kedaluwarsa saat `buckets.size > 5000` agar kebal dari memory exhaustion.
- **Verifikasi:** `npm run lint && npm run test:ci`
- **Commit:**
  ```bash
  git add src/config/env.js src/middleware/security.js src/app.js
  git commit -m "fix(security): support multi-origin CORS and prune expired rate-limit buckets"
  ```

### Commit 2 — Kebijakan Password Lebih Kuat (Batas Bcrypt 72 Byte & Karakter)
- **File:** `src/services/authService.js`
- **Detail teknis:**
  - Di `register()`, tambahkan batas maksimum panjang password `Buffer.byteLength(rawPassword, 'utf8') > 72` (mencegah silent truncation bcrypt).
  - Buat helper `isStrongPassword(pw)` minimal 8 karakter dengan kombinasi huruf dan angka.
  - Pastikan seluruh test di `tests/` tetap lulus (atau sesuaikan jika ada test pakai password tanpa angka — cek dulu dengan `npm run test:ci`!).
- **Verifikasi:** `npm run lint && npm run test:ci`
- **Commit:**
  ```bash
  git add src/services/authService.js
  git commit -m "fix(auth): enforce alphanumeric password policy and bcrypt 72-byte limit"
  ```

### Commit 3 — Penyempurnaan `sonar-project.properties`
- **File:** `sonar-project.properties`
- **Detail teknis:**
  - Tambahkan `sonar.cpd.exclusions=tests/**,public/images/**` agar test setup tidak menaikkan angka duplikasi kode secara semu.
  - Tambahkan komentar referensi syarat Quality Gate UAS (`New Bugs BLOCKER/CRITICAL = 0`, `Coverage >= 70%`, `Duplication < 15%`).
- **Commit:**
  ```bash
  git add sonar-project.properties
  git commit -m "ci(sonar): tune duplication exclusions and document quality gate rules"
  ```

### Commit 4 — Tambahkan Job Trivy Misconfig & Secret Scan di GitHub Actions
- **File:** `.github/workflows/ci.yml`
- **Detail teknis:** Tambahkan job `iac-misconfig-scan`:
  ```yaml
  iac-misconfig-scan:
    name: Trivy IaC & Misconfig Scan
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Scan Dockerfile and Docker Compose configs
        uses: aquasecurity/trivy-action@0.28.0
        with:
          scan-type: config
          scan-ref: .
          severity: CRITICAL,HIGH
          exit-code: "0"
          format: table
  ```
- **Commit:**
  ```bash
  git add .github/workflows/ci.yml
  git commit -m "ci(security): add Trivy IaC misconfiguration scan to CI workflow"
  ```

### Commit 5 — Isi Laporan Temuan Keamanan Aktual (`docs/SECURITY_REPORT.md`)
- **File:** `docs/SECURITY_REPORT.md`
- **Detail teknis:**
  - Jalankan scan nyata di SonarQube lokal (`http://localhost:9000`) menggunakan `sonarsource/sonar-scanner-cli:latest`.
  - Isi angka **asli** hasil scan (Bugs, Vulnerabilities, Security Hotspots, Code Smells, Coverage %, Duplication %) — **jangan mengarang angka!**
  - Tambahkan link/nama screenshot yang akan dimasukkan ke laporan PDF dan checklist bukti remediasi minimal 3 kerentanan.
- **Commit:**
  ```bash
  git add docs/SECURITY_REPORT.md
  git commit -m "docs(security): record verified SonarQube quality gate and remediation matrix"
  ```

---

## Push & Pull Request ke `develop`

```bash
git push -u origin feature/devsecops-hardening
gh pr create --base develop --head feature/devsecops-hardening --title "fix(security): CORS, rate-limit pruning, password policy, and SAST docs"
```

---

## Persiapan Tanya Jawab Individual (Bobot 20%)
1. **Apa 3 syarat wajib Quality Gate SonarQube di soal UAS?** → Tidak ada bug baru `BLOCKER`/`CRITICAL`, code coverage ≥ 70%, dan duplikasi kode < 15%.
2. **Apa itu SAST vs SCA?** → SAST (SonarQube) memindai source code statis tanpa menjalankan aplikasi; SCA/image scan (Trivy) memindai dependency (`package-lock.json`) dan layer OS image Docker terhadap CVE.
3. **Sebutkan 3 remediasi keamanan nyata di aplikasi ini.** → Parameterized SQL (cegah SQLi), `escapeHtml()` + CSP `helmet` (cegah XSS), bcryptjs + Ansible Vault + non-root container (`USER node`).

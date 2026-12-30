# Tugas Teknis #1 — `imadezzatf` (Repository Lead & GitFlow Governance)

- **Komponen UAS:** a) Repository & Version Control
- **Branch kerja:** `feature/repo-governance`
- **File fokus:** `CONTRIBUTING.md`, `.github/pull_request_template.md`, `.github/CODEOWNERS`, `.gitignore`, `README.md`

---

## 0. Setup Awal (Sekali Saja)

```bash
git checkout develop
git pull origin develop
git checkout -b feature/repo-governance
```

*(Pastikan identitas lokal GitHub sesuai akun `imadezzatf`.)*

---

## 5 Commit Bermakna (Kerjakan Berurutan)

### Commit 1 — Dokumentasi Panduan Kontribusi & Tugas Tim
- **File:** `CONTRIBUTING.md` dan `docs/tasks/*`
- **Yang dikerjakan:**
  - Pastikan tabel nama asli, NIM, dan username GitHub ke-9 anggota sudah lengkap di `CONTRIBUTING.md`.
  - Pastikan file panduan di `docs/tasks/` ikut masuk agar seluruh anggota bisa membacanya langsung di GitHub.
- **Cek cepat:** pastikan link markdown antar file tidak broken.
- **Commit:**
  ```bash
  git add CONTRIBUTING.md docs/tasks/
  git commit -m "docs(repo): add CONTRIBUTING guide and per-member technical task docs"
  ```

### Commit 2 — Pull Request Template (Checklist DevSecOps)
- **File baru:** `.github/pull_request_template.md`
- **Contoh isi:**
  ```markdown
  ## Ringkasan Perubahan
  - ...

  ## File Utama yang Diubah
  - `path/to/file`

  ## Bukti Pengujian Lokal
  - Tempel output singkat test / lint / config check / screenshot.

  ## Checklist Wajib Sebelum Merge
  - [ ] Branch dibuat dari `develop` (bukan direct push ke `main`/`develop`)
  - [ ] Identitas commit sesuai akun GitHub sendiri
  - [ ] `npm run lint` / `npm run test:ci` / validasi config sudah dijalankan
  - [ ] Tidak ada file `.env`, `.vault_pass`, token, atau password plaintext
  - [ ] Minimal 1 reviewer sudah diminta
  ```
- **Commit:**
  ```bash
  git add .github/pull_request_template.md
  git commit -m "docs(github): add pull request template with DevSecOps checklist"
  ```

### Commit 3 — File `CODEOWNERS` untuk 9 Area Teknis
- **File baru:** `.github/CODEOWNERS`
- **Contoh isi:**
  ```text
  # Default repository owner
  * @imadezzatf

  # Technical areas (9 members)
  /src/db/ @akmaladitya615-lab
  /src/services/productService.js @akmaladitya615-lab
  /src/services/orderService.js @akmaladitya615-lab
  /src/routes/ @akmaladitya615-lab
  /public/ @Allfar2516
  /tests/ @azisyahrijal8-dot
  /scripts/lint.js @azisyahrijal8-dot
  /Jenkinsfile @FaeyDev
  /scripts/build.js @FaeyDev
  /.github/workflows/ @FaeyDev
  /sonar-project.properties @Linomoney
  /src/middleware/security.js @Linomoney
  /docs/SECURITY_REPORT.md @Linomoney
  /ansible/ @maulanaabdulaziz
  /Dockerfile @raihanavandi25-pixel
  /.dockerignore @raihanavandi25-pixel
  /docker-compose.yml @raihanavandi25-pixel
  /docker-compose.monitoring.yml @raihanavandi25-pixel
  /nginx/ @raihanavandi25-pixel
  /src/metrics/ @rifkimujahidina-creator
  /monitoring/ @rifkimujahidina-creator
  /elk/ @rifkimujahidina-creator
  /docker-compose.elk.yml @rifkimujahidina-creator
  /docs/DEMO_GUIDE.md @rifkimujahidina-creator
  ```
- **Commit:**
  ```bash
  git add .github/CODEOWNERS
  git commit -m "docs(github): add CODEOWNERS mapping for all 9 technical roles"
  ```

### Commit 4 — Perketat `.gitignore`
- **File:** `.gitignore`
- **Yang ditambahkan di bagian bawah:**
  ```gitignore
  # Database dumps, temp backups, and scanner reports
  *.sql.gz
  *.dump
  *.bak
  *.swp
  .env.local.*
  trivy-report.*
  sonar-report.*
  ```
- **Verifikasi:**
  ```bash
  git check-ignore -v .vault_pass .env trivy-report.json
  ```
- **Commit:**
  ```bash
  git add .gitignore
  git commit -m "chore(gitignore): ignore db dumps, backups, and security scan reports"
  ```

### Commit 5 — Lengkapi `README.md` (Badge CI, Tabel Tim & Ringkasan Branch Protection)
- **File:** `README.md`
- **Yang ditambahkan:**
  - Badge GitHub Actions di baris atas:
    ```markdown
    ![CI Pipeline](https://github.com/imadezzatf/nutech-kelompok9-ecommerce/actions/workflows/ci.yml/badge.svg)
    ```
  - Tabel anggota kelompok (Nama, NIM, GitHub username, Peran teknis) + link ke `CONTRIBUTING.md` dan `docs/tasks/README.md`.
  - Ringkasan aturan branch protection (`main` dan `develop`: min. 1 reviewer, CI hijau, no direct push).
- **Commit:**
  ```bash
  git add README.md
  git commit -m "docs(readme): add CI status badge, team matrix, and branch rules"
  ```

---

## Push & Pull Request ke `develop`

```bash
git push -u origin feature/repo-governance
gh pr create --base develop --head feature/repo-governance --title "docs(repo): governance, CODEOWNERS, PR template, and task guides"
```
Setelah di-approve 1 teman & CI hijau → merge dengan **Create a merge commit**.

---

## Tugas Non-Commit (Admin GitHub)
1. Pastikan ke-8 teman sudah klik **Accept invitation**.
2. Aktifkan Branch Protection di **Settings → Branches / Rulesets** untuk `main` dan `develop` (Require PR, 1 reviewer, required status checks: `Test & Coverage (Node 22)`, `Docker Multi-Stage Build & Trivy Scan`, `Gitleaks Secret Scan`, blokir direct/force push).

---

## Persiapan Tanya Jawab Individual (Bobot 20%)
1. **Kenapa memakai GitFlow (`main`, `develop`, `feature/*`, `hotfix/*`)?** → Memisahkan kode stabil produksi (`main`), integrasi harian (`develop`), fitur paralel (`feature/*`), dan perbaikan darurat (`hotfix/*`).
2. **Kenapa merge PR memakai merge commit, bukan squash?** → Agar kontribusi ≥5 commit per anggota tetap terlihat utuh dan mudah diaudit.
3. **Apa fungsi branch protection & CODEOWNERS?** → Mencegah kode belum direview/gagal CI masuk ke branch utama serta memastikan pemilik komponen terkait ikut mereview perubahan.

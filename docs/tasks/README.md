# Panduan Teknis Per Anggota — Kelompok 9 (NuTech Digital E-Commerce)

Setiap anggota cukup membuka **1 file panduan sesuai username GitHub-nya sendiri**. Di dalam setiap file sudah ada:
- Setup awal (branch & identitas Git)
- **5 commit bermakna** lengkap dengan lokasi file, detail teknis, contoh kode/konfigurasi, dan cara tes lokal
- Cara push & buka Pull Request ke `develop`
- Persiapan **Tanya Jawab Individual (bobot 20%)** saat presentasi UAS

> **Aturan wajib:** Jangan membuat commit palsu, jangan mengubah author commit lama, jangan *direct push* ke `main` / `develop`, dan selalu merge PR memakai **Create a merge commit** (bukan *Squash and merge*) agar setiap commit anggota tetap tercatat terpisah.

## Daftar Panduan (9 Anggota)

| # | GitHub Username | Nama / Peran | Komponen UAS | Branch | Panduan |
|---|---|---|---|---|---|
| 1 | `imadezzatf` | Repository Lead & GitFlow Governance | a) Repo & Version Control | `feature/repo-governance` | [01-imadezzatf-repo-lead.md](01-imadezzatf-repo-lead.md) |
| 2 | `akmaladitya615-lab` | Backend API & Database Engineer | Objek Aplikasi (Node.js + PostgreSQL) | `feature/backend-enhancements` | [02-akmaladitya615-lab-backend.md](02-akmaladitya615-lab-backend.md) |
| 3 | `Allfar2516` | Frontend UI/UX Engineer | Objek Aplikasi (Storefront Web) | `feature/storefront-ux` | [03-allfar2516-frontend.md](03-allfar2516-frontend.md) |
| 4 | `azisyahrijal8-dot` | QA & Automated Testing Engineer | b) Unit Test & Coverage ≥70% | `feature/qa-test-coverage` | [04-azisyahrijal8-dot-qa-testing.md](04-azisyahrijal8-dot-qa-testing.md) |
| 5 | `FaeyDev` | CI/CD Jenkins & GitHub Actions Engineer | b) CI & d) CD + Rollback | `feature/cicd-hardening` | [05-faeydev-cicd-jenkins.md](05-faeydev-cicd-jenkins.md) |
| 6 | `Linomoney` | DevSecOps & SonarQube Engineer | b) SAST SonarQube & Keamanan | `feature/devsecops-hardening` | [06-linomoney-devsecops-sonarqube.md](06-linomoney-devsecops-sonarqube.md) |
| 7 | `maulanaabdulaziz` | Ansible & Vault Engineer | c) Configuration Management | `feature/ansible-improvements` | [07-maulanaabdulaziz-ansible-vault.md](07-maulanaabdulaziz-ansible-vault.md) |
| 8 | `raihanavandi25-pixel` | Docker & Nginx Engineer | e) Kontainerisasi & Orkestrasi | `feature/docker-nginx-hardening` | [08-raihanavandi25-pixel-docker-nginx.md](08-raihanavandi25-pixel-docker-nginx.md) |
| 9 | `rifkimujahidina-creator` | Observability & ELK Engineer | f) Monitoring & g) ELK Logging | `feature/observability-elk` | [09-rifkimujahidina-creator-observability-elk.md](09-rifkimujahidina-creator-observability-elk.md) |

*(Catatan: Jika ingin tukar peran, tinggal tukar file panduannya saja.)*

## Cek Progres Commit Semua Anggota

```bash
git fetch origin
git shortlog -sn --no-merges origin/develop
```

Target: setiap nama/username muncul dengan **minimal 5** commit non-merge.

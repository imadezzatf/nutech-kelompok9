# Tugas Teknis #7 — `maulanaabdulaziz` (Ansible & Vault Engineer)

- **Komponen UAS:** c) Configuration Management dengan Ansible & Ansible Vault
- **Branch kerja:** `feature/ansible-improvements`
- **File fokus:** `ansible/preflight.yml`, `ansible/deploy.yml`, `ansible/group_vars/staging/vars.yml`, `ansible/group_vars/production/vars.yml`, `ansible/host_vars/*.yml`, `ansible/README.md`

> **PENTING:** File `ansible/.vault_pass` **TIDAK BOLEH** di-commit! Minta password Vault dari ketua kelompok melalui jalur privat (bukan GitHub/public chat).

---

## 0. Setup Awal

```bash
git clone https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git
cd nutech-kelompok9-ecommerce
git config --local user.name "Maulana Abdul Aziz"
git config --local user.email "EMAIL_GITHUB_TERVERIFIKASI_KAMU"

git checkout develop
git pull origin develop
git checkout -b feature/ansible-improvements
```

Cek validasi Ansible memakai container `nutech-jenkins` yang sudah punya `ansible 2.19`:
```bash
docker run --rm --entrypoint sh -v "${PWD}/ansible:/ansible" nutech-jenkins -c "cd /ansible && ansible --version"
```

---

## 5 Commit Bermakna (Kerjakan Berurutan)

### Commit 1 — Playbook Preflight Check (`ansible/preflight.yml`)
- **File baru:** `ansible/preflight.yml`
- **Detail teknis:** Buat playbook idempotent (`changed_when: false`) yang memeriksa sebelum deployment:
  - Docker CLI tersedia (`docker --version`)
  - Docker Compose tersedia (`docker compose version`)
  - Ruang disk tersedia di `/` (`df -h /`)
  - File `docker-compose.yml` ada di `{{ playbook_dir }}/..` (`ansible.builtin.stat`)
- **Verifikasi:**
  ```bash
  docker run --rm --entrypoint sh -v "${PWD}/ansible:/ansible" nutech-jenkins -c "cd /ansible && ansible-playbook --syntax-check preflight.yml -i inventory/staging/hosts.yml --vault-password-file .vault_pass"
  ```
- **Commit:**
  ```bash
  git add ansible/preflight.yml
  git commit -m "feat(ansible): add preflight verification playbook before deploy"
  ```

### Commit 2 — Backup `.env` Sebelumnya & Parameter Rollback Eksplisit
- **File:** `ansible/deploy.yml`
- **Detail teknis:**
  - Sebelum task *Render environment file*, tambahkan task `ansible.builtin.stat` + `ansible.builtin.copy` (`remote_src: true`) untuk mencadangkan `.env.<env>` lama ke `.env.<env>.prev` (dengan `no_log: true`, `mode: '0600'`).
  - Dukung variabel opsional `target_version: "{{ rollback_version | default(app_version) }}"`.
- **Verifikasi:** `--syntax-check` untuk staging & production.
- **Commit:**
  ```bash
  git add ansible/deploy.yml
  git commit -m "feat(ansible): backup previous env file and support rollback_version var"
  ```

### Commit 3 — Pisahkan Parameter Health Check & Retensi Log per Environment
- **File:** `ansible/group_vars/staging/vars.yml`, `ansible/group_vars/production/vars.yml`, `ansible/deploy.yml`
- **Detail teknis:**
  - Di `staging/vars.yml`: tambahkan `health_check_retries: 8`, `health_check_delay: 5`, `log_retention_days: 7`.
  - Di `production/vars.yml`: tambahkan `health_check_retries: 12`, `health_check_delay: 10`, `log_retention_days: 30`.
  - Pakai variabel tersebut pada task `Wait for application /health endpoint` di `ansible/deploy.yml` (`retries: "{{ health_check_retries | default(10) }}"`, `delay: "{{ health_check_delay | default(6) }}"`).
- **Commit:**
  ```bash
  git add ansible/group_vars/staging/vars.yml ansible/group_vars/production/vars.yml ansible/deploy.yml
  git commit -m "feat(ansible): separate health check and log retention vars per environment"
  ```

### Commit 4 — Tambahkan Batas Resource per Host di `host_vars/`
- **File:** `ansible/host_vars/staging-app.yml`, `ansible/host_vars/prod-app.yml`
- **Detail teknis:**
  - `staging-app.yml`: `container_mem_limit: "256m"`, `container_cpu_limit: "0.5"`, `backup_enabled: false`.
  - `prod-app.yml`: `container_mem_limit: "512m"`, `container_cpu_limit: "1.0"`, `backup_enabled: true`.
- **Verifikasi:** `--syntax-check` untuk staging & production.
- **Commit:**
  ```bash
  git add ansible/host_vars/staging-app.yml ansible/host_vars/prod-app.yml
  git commit -m "feat(ansible): define host-level resource limits and backup flags"
  ```

### Commit 5 — Panduan Operasional Ansible & Vault (`ansible/README.md`)
- **File baru:** `ansible/README.md`
- **Detail teknis:** Dokumentasikan:
  - Perbedaan `provision.yml`, `preflight.yml`, dan `deploy.yml`.
  - Hierarki `inventory/` → `group_vars/all.yml` → `group_vars/<env>/` → `host_vars/<host>.yml`.
  - Perintah `ansible-vault view`, `ansible-vault edit`, dan `ansible-vault rekey` (rotasi password).
  - Contoh output idempotency (`changed=0` pada eksekusi kedua).
- **Commit:**
  ```bash
  git add ansible/README.md
  git commit -m "docs(ansible): add Vault operations and idempotent playbook runbook"
  ```

---

## Push & Pull Request ke `develop`

```bash
git push -u origin feature/ansible-improvements
gh pr create --base develop --head feature/ansible-improvements --title "feat(ansible): preflight check, env backup, per-env vars, and Vault docs"
```

---

## Persiapan Tanya Jawab Individual (Bobot 20%)
1. **Apa arti idempotent di Ansible?** → Playbook yang dijalankan berulang kali menghasilkan state akhir yang sama tanpa error atau perubahan tak perlu (`changed=0` pada run kedua).
2. **Apa beda `group_vars/` dan `host_vars/`?** → `group_vars/` menyimpan konfigurasi bersama per grup/environment (`staging`, `production`), sedangkan `host_vars/` menyimpan override spesifik per server.
3. **Kenapa task render `.env` diberi `no_log: true` dan `mode: "0600"`?** → `no_log` mencegah secret Vault tercetak di console output Jenkins, dan `0600` membatasi akses baca file hanya untuk pemilik.

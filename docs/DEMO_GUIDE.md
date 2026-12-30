# Panduan Demo Live UAS (12–15 Menit)

## Pra-Demo (Checklist)
1. Pastikan seluruh service berjalan:
   - `docker compose ps` → semua `healthy`
   - Jenkins (`http://localhost:8081`)
   - SonarQube (`http://localhost:9000`)
   - Prometheus (`http://localhost:9090`) & Alertmanager (`http://localhost:9093`)
   - Grafana (`http://localhost:3000`)
   - Kibana (`http://localhost:5601`) & Elasticsearch (`http://127.0.0.1:9200/_cat/indices?v`)
2. Siapkan terminal dengan repository `nutech-kelompok9-ecommerce`.

## Urutan Demonstrasi
1. **Aplikasi E-Commerce (2 menit):**
   - Buka `http://localhost:8080`, tunjukkan katalog, filter kategori, registrasi/login, tambah ke keranjang, dan checkout.
   - Tunjukkan `/health` (JSON healthy + status DB) dan `/metrics` (format Prometheus).
2. **Docker Multi-Stage & Compose (2 menit):**
   - Jalankan `docker images nutech-ecommerce` → perlihatkan ukuran image `production` lebih kecil dari `builder`.
   - Jalankan `docker compose ps` → semua service `healthy` dengan named network & volume.
3. **CI/CD Jenkins & SonarQube (4 menit):**
   - Tunjukkan 10 stage di `Jenkinsfile` (termasuk `post { failure }` di setiap stage & `Rollback`).
   - Tunjukkan hasil analisis SonarQube Quality Gate (0 BLOCKER/CRITICAL bug, coverage ≥ 70%, duplikasi < 15%).
   - Demonstrasikan fail-safe: ubah threshold/tambah bug sementara pada branch demo agar terlihat pipeline berhenti otomatis saat Quality Gate gagal.
4. **Ansible & Vault (2 menit):**
   - Jalankan `head -n 5 ansible/group_vars/staging/vault.yml` untuk membuktikan tidak ada secret plaintext.
   - Jalankan `ansible-playbook ansible/provision.yml -i ansible/inventory/staging/hosts.yml --vault-password-file ansible/.vault_pass` (idempotent: `changed=0` saat dijalankan ulang).
5. **Monitoring & Simulasi Alert (3 menit):**
   - Buka Grafana dashboard `NuTech Digital E-Commerce — Observability Dashboard` (8 panel).
   - Generate traffic ringan ke `http://localhost:8080/api/products`.
   - **Simulasi kegagalan:** hentikan container app sementara (`docker compose stop app`), tunjukkan target `DOWN` di Prometheus, alert `ServiceDown` aktif (>1 menit), lalu nyalakan kembali (`docker compose start app`).
6. **ELK Stack (2 menit):**
   - Jalankan `curl http://127.0.0.1:9200/_cat/indices?v` → tunjukkan indeks terpisah `nginx-logs-*` dan `app-logs-*`.
   - Buka Kibana Dashboard (`NuTech E-Commerce Log Dashboard`) dengan 5 visualisasi dan aturan alert error > 10 dalam 5 menit.

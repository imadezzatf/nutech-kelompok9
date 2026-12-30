# Tugas Teknis #8 — `raihanavandi25-pixel` (Docker & Nginx Engineer)

- **Komponen UAS:** e) Kontainerisasi & Orkestrasi Docker + Reverse Proxy Nginx
- **Branch kerja:** `feature/docker-nginx-hardening`
- **File fokus:** `Dockerfile`, `.dockerignore`, `nginx/nginx.conf`, `docker-compose.yml`, `docker-compose.monitoring.yml`, `docs/ARCHITECTURE.md`

---

## 0. Setup Awal

```bash
git clone https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git
cd nutech-kelompok9-ecommerce
git config --local user.name "raihanavandi25-pixel"
git config --local user.email "EMAIL_GITHUB_TERVERIFIKASI_KAMU"

git checkout develop
git pull origin develop
git checkout -b feature/docker-nginx-hardening
```

---

## 5 Commit Bermakna (Kerjakan Berurutan)

### Commit 1 — Label OCI & Perketat `.dockerignore`
- **File:** `Dockerfile`, `.dockerignore`
- **Detail teknis:**
  - Di stage `production` pada `Dockerfile`, tambahkan label OCI standar:
    ```dockerfile
    LABEL org.opencontainers.image.title="NuTech Digital E-Commerce" \
          org.opencontainers.image.description="Production Alpine image for NuTech Store" \
          org.opencontainers.image.source="https://github.com/imadezzatf/nutech-kelompok9-ecommerce"
    ```
  - Di `.dockerignore`, tambahkan `docker-compose*.yml`, `Jenkinsfile`, `sonar-project.properties`, dan `*.bak` agar build context makin kecil.
- **Verifikasi:** `docker build --target production -t nutech-ecommerce:test .`
- **Commit:**
  ```bash
  git add Dockerfile .dockerignore
  git commit -m "build(docker): add OCI labels and tighten dockerignore build context"
  ```

### Commit 2 — Aktifkan Gzip & Batasi Akses `/metrics` di Nginx
- **File:** `nginx/nginx.conf`
- **Detail teknis:**
  - Di blok `http {}`, aktifkan kompresi gzip untuk `application/json`, `text/css`, `application/javascript`, dan `image/svg+xml`.
  - Di `location /metrics`, tambahkan pembatasan subnet internal (`allow 127.0.0.1; allow 10.0.0.0/8; allow 172.16.0.0/12; allow 192.168.0.0/16; deny all;`) agar metrik internal tidak terbuka bebas ke publik.
- **Verifikasi:** `docker run --rm -v "${PWD}/nginx/nginx.conf:/etc/nginx/nginx.conf:ro" nginx:1.28-alpine nginx -t` *(catatan: upstream `app` perlu berada di network `nutech_net` saat uji penuh: `docker exec nutech-kelompok9-ecommerce-nginx-1 nginx -t`)*
- **Commit:**
  ```bash
  git add nginx/nginx.conf
  git commit -m "fix(nginx): enable gzip compression and restrict /metrics to internal subnets"
  ```

### Commit 3 — Custom JSON Error Response untuk `502`/`503`/`504` di Nginx
- **File:** `nginx/nginx.conf`
- **Detail teknis:** Tambahkan blok error page JSON agar jika container `app` sedang down/restart, client menerima response JSON rapi alih-alih HTML bawaan Nginx:
  ```nginx
  error_page 502 503 504 = @backend_unavailable;
  location @backend_unavailable {
      default_type application/json;
      return 503 '{"error":"Service temporarily unavailable","code":"UPSTREAM_DOWN"}';
  }
  ```
- **Commit:**
  ```bash
  git add nginx/nginx.conf
  git commit -m "feat(nginx): return structured JSON payload on upstream 502/503/504 errors"
  ```

### Commit 4 — Log Rotation & Batas Resource Container di Docker Compose
- **File:** `docker-compose.yml`, `docker-compose.monitoring.yml`
- **Detail teknis:** Tambahkan pada setiap service di `docker-compose.yml` & `docker-compose.monitoring.yml`:
  ```yaml
  logging:
    driver: json-file
    options:
      max-size: "10m"
      max-file: "3"
  ```
  Tambahkan juga `mem_limit` yang proporsional (mis. `app: 256m`, `db: 512m`, `nginx: 128m`, `prometheus: 512m`) agar 1 container tidak menghabiskan RAM host.
- **Verifikasi:** `docker compose config --quiet && docker compose -f docker-compose.monitoring.yml config --quiet`
- **Commit:**
  ```bash
  git add docker-compose.yml docker-compose.monitoring.yml
  git commit -m "build(compose): add json-file log rotation and container memory limits"
  ```

### Commit 5 — Dokumentasi Ukuran Multi-Stage Image & Peta Port (`docs/ARCHITECTURE.md`)
- **File:** `docs/ARCHITECTURE.md`
- **Detail teknis:** Tambahkan tabel aktual:
  - Perbandingan ukuran image (`builder`: **342 MB** vs `production`: **268 MB**, hemat 74 MB / ~21.6%).
  - Daftar port seluruh service (`nginx: 8080`, `prometheus: 9090`, `grafana: 3000`, `alertmanager: 9093`, `jenkins: 8081`, `sonarqube: 9000`, `elasticsearch: 9200`, `kibana: 5601`, `logstash: 5044`).
- **Commit:**
  ```bash
  git add docs/ARCHITECTURE.md
  git commit -m "docs(architecture): add image size comparison and service port map"
  ```

---

## Push & Pull Request ke `develop`

```bash
git push -u origin feature/docker-nginx-hardening
gh pr create --base develop --head feature/docker-nginx-hardening --title "build(docker,nginx): OCI labels, gzip, metrics ACL, log rotation, and docs"
```

---

## Persiapan Tanya Jawab Individual (Bobot 20%)
1. **Kenapa memakai multi-stage build?** → Memisahkan dependency build (`jest`, `supertest`, `scripts/`) dari runtime produksi sehingga image `production` jauh lebih kecil (268 MB vs 342 MB) dan attack surface lebih sempit.
2. **Kenapa container `app` jalan sebagai `USER node`?** → Menerapkan *least privilege* agar jika terjadi eksploitasi di aplikasi, penyerang tidak langsung mendapat akses `root` container.
3. **Kenapa `nginx-exporter` memakai healthcheck exec-form tanpa `/bin/sh`?** → Karena image resminya minimal/distroless tanpa shell `/bin/sh`.

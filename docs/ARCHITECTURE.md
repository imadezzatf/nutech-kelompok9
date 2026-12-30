# Arsitektur Teknis — NuTech Digital E-Commerce

## 1. Deskripsi Aplikasi
**NuTech Store** adalah aplikasi e-commerce berbasis Node.js (Express) dan PostgreSQL dengan frontend web modern (HTML/CSS/Vanilla JS tanpa build step berat) yang mencakup:
- Katalog produk dengan pencarian & filter kategori (`GET /api/products`, `GET /api/products/categories`)
- Autentikasi aman berbasis JWT + bcrypt (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`)
- CRUD produk khusus role admin (`POST/PUT/DELETE /api/products/:id`)
- Keranjang & checkout transaksional dengan penguncian baris (`SELECT ... FOR UPDATE`) dan rollback otomatis bila stok tidak cukup (`POST /api/orders`)
- Endpoint observabilitas: `/health` (readiness DB) dan `/metrics` (Prometheus `prom-client`)
- Logging JSON terstruktur ke `stdout` untuk ingestion Filebeat → Logstash → Elasticsearch

## 2. Diagram Alur End-to-End Pipeline

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant GH as GitHub
    participant JK as Jenkins
    participant SQ as SonarQube
    participant ANS as Ansible + Vault
    participant STG as Staging Stack
    participant PRD as Production Stack
    participant OBS as Prometheus/Grafana & ELK

    Dev->>GH: Push feature/* -> PR develop
    GH->>JK: Trigger Webhook
    JK->>JK: Checkout -> Build -> Jest (>=70%)
    JK->>SQ: SAST Scan + Quality Gate
    SQ-->>JK: PASSED / FAILED
    JK->>JK: Archive Artifact + Build Alpine Image
    JK->>ANS: deploy.yml -i staging
    ANS->>STG: Deploy & Health Check (3x / 30s)
    STG-->>JK: HTTP 200 Healthy
    JK->>Dev: Manual Production Gate (main)
    Dev-->>JK: Approve
    JK->>ANS: deploy.yml -i production
    ANS->>PRD: Deploy (Auto Rollback jika gagal)
    PRD-->>OBS: Metrics (/metrics) + Logs (JSON & Nginx)
```

## 3. Struktur Repository

```text
nutech-kelompok9-ecommerce/
├── .github/workflows/ci.yml       # GitHub Actions (Test, Docker size check, Trivy, Gitleaks)
├── ansible/
│   ├── ansible.cfg
│   ├── provision.yml              # Provisioning server (idempotent)
│   ├── deploy.yml                 # Deploy stack (idempotent, Vault-backed)
│   ├── inventory/{staging,production}/hosts.yml
│   ├── group_vars/
│   │   ├── all.yml
│   │   ├── staging/{vars.yml,vault.yml}
│   │   └── production/{vars.yml,vault.yml}
│   └── host_vars/{staging-app.yml,prod-app.yml}
├── docs/                          # Dokumentasi teknis, demo, keamanan, setup manual
├── elk/
│   ├── filebeat/filebeat.yml      # Docker autodiscover (co.elastic.logs/enabled)
│   ├── logstash/pipeline/logstash.conf
│   └── kibana/{dashboard.ndjson,alert-rule.json}
├── monitoring/
│   ├── alertmanager/alertmanager.yml
│   ├── grafana/provisioning/
│   │   ├── datasources/prometheus.yml
│   │   └── dashboards/{dashboards.yml,nutech-ecommerce.json}
│   └── prometheus/{prometheus.yml,alert.rules.yml}
├── nginx/nginx.conf               # Reverse proxy, security headers, stub_status, custom access log
├── public/                        # Storefront UI + SVG lokal
├── scripts/{build.js,lint.js}
├── src/                           # Express API, services, middleware, Prometheus, logger
├── tests/                         # Jest + Supertest unit & integration tests
├── Dockerfile                     # Multi-stage builder -> production alpine (non-root)
├── docker-compose.yml             # Stack utama (app, db, nginx, nginx-exporter, prometheus)
├── docker-compose.monitoring.yml  # Grafana, Alertmanager, node-exporter, cAdvisor
├── docker-compose.elk.yml         # Elasticsearch, Logstash, Kibana, Filebeat
├── Jenkinsfile                    # Declarative 10-stage pipeline + auto rollback
└── sonar-project.properties
```

## 4. Pemisahan Environment (Ansible)

| Variabel | Staging | Production |
|---|---|---|
| `deploy_env` | `staging` | `production` |
| `app_port` | `8085` | `8080` |
| `app_version` | `1.0.0` (override CI) | `1.0.0` (override CI) |
| `db_name` | `nutech_ecommerce_staging` | `nutech_ecommerce_prod` |
| `prometheus_port` | `9091` | `9090` |
| Secret (`db_password`, `jwt_secret`, `admin_password`) | `vault.yml` (AES256) | `vault.yml` (AES256) |

## 5. Ukuran Multi-Stage Docker Image

| Stage / Target | Base Image | Ukuran | Keterangan |
|---|---|---|---|
| `builder` | `node:22-alpine` | **342 MB** | Berisi `devDependencies` (`jest`, `supertest`), `src/`, dan `scripts/` |
| `production` | `node:22-alpine` | **268 MB** | Minimal runtime (`dist/`, prod `node_modules`), user non-root `node` |

> **Efisiensi:** Pengurangan ukuran sebesar **74 MB (~21,6%)** serta *attack surface* yang lebih kecil karena tidak menyertakan build tools, test suite, maupun kredensial.

## 6. Peta Port Service

| Service | Port | Stack / File Compose |
|---|---|---|
| `nginx` | `8080` | `docker-compose.yml` (Reverse Proxy) |
| `prometheus` | `9090` | `docker-compose.yml` |
| `grafana` | `3000` | `docker-compose.monitoring.yml` |
| `alertmanager` | `9093` | `docker-compose.monitoring.yml` |
| `jenkins` | `8081` | CI/CD Server |
| `sonarqube` | `9000` | SAST / Quality Gate |
| `elasticsearch` | `9200` | `docker-compose.elk.yml` |
| `kibana` | `5601` | `docker-compose.elk.yml` |
| `logstash` | `5044` | `docker-compose.elk.yml` (Beats input) |
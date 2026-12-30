# NuTech Digital E-Commerce — DevSecOps Capstone (Kelompok 9)

Platform e-commerce **NuTech Store** berbasis **Node.js (Express) + PostgreSQL** yang dilengkapi pipeline **DevSecOps end-to-end** sesuai spesifikasi UAS **KBTI210102 — DevOpsSec**.

> **Catatan Repository:** Repository ini (`nutech-kelompok9-ecommerce`) dibuat terpisah dari `nutech-kelompok9` (Helpdesk Django+Vue) agar proyek lama tidak terganggu.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    Dev["Developer (GitFlow)"] -->|Push / PR| GH["GitHub Public Repo\n(main, develop, feature/*, hotfix/*)"]
    GH -->|Webhook / smee| JK["Jenkins CI/CD\n(10 Stages + Rollback)"]
    JK -->|Lint, Jest >=70%, Build| NODE["Node.js 22 Test Runner"]
    JK -->|SAST + Quality Gate| SQ["SonarQube Community"]
    JK -->|Deploy Staging / Prod| ANS["Ansible Playbooks\n+ Ansible Vault"]
    ANS --> DC["Docker Compose Stack"]

    subgraph DC["NuTech E-Commerce Stack (nutech_net)"]
      NGX["Nginx Reverse Proxy\n(:8080)"] --> APP["Node.js E-Commerce App\n(:3000, /health, /metrics)"]
      APP --> DB["PostgreSQL 16"]
      NEX["nginx-exporter (:9113)"] --> NGX
    end

    PROM["Prometheus (:9090)"] -->|Scrape| APP
    PROM -->|Scrape| NEX
    PROM -->|Scrape| NE["node-exporter (:9100)"]
    PROM -->|Scrape| CAD["cAdvisor (:8080)"]
    PROM -->|Rules| AM["Alertmanager (:9093)"]
    GRAF["Grafana (:3000)\n(8+ Panel Provisioned)"] --> PROM

    FB["Filebeat\n(Docker Autodiscover)"] -->|Beats :5044| LS["Logstash\n(Grok + JSON Filter)"]
    LS -->|nginx-logs-* & app-logs-*| ES["Elasticsearch 8.11\n(single-node)"]
    KB["Kibana (:5601)\n(5 Visualizations + Alert)"] --> ES
```

---

## Pemetaan Requirement UAS (a s.d. g)

| Komponen | Status & Lokasi File |
|---|---|
| **a) Repository & GitFlow** | Branch `main`, `develop`, `feature/*`, `hotfix/*`, `.gitignore`, `README.md`, `docs/` |
| **b) CI dengan Jenkins & SonarQube** | [`Jenkinsfile`](Jenkinsfile) (semua stage punya `post { failure }`), [`sonar-project.properties`](sonar-project.properties), [`.github/workflows/ci.yml`](.github/workflows/ci.yml) |
| **c) Ansible & Vault** | [`ansible/provision.yml`](ansible/provision.yml), [`ansible/deploy.yml`](ansible/deploy.yml), `ansible/inventory/{staging,production}/hosts.yml`, `ansible/group_vars/`, `ansible/host_vars/`, `vault.yml` (terenkripsi AES256) |
| **d) CD, Staging Health Check & Rollback** | Stage `Deploy Staging`, `Health Check Staging` (3× retry, 30s), `Production Gate` (`input`), `Deploy Production`, `Rollback` otomatis di `Jenkinsfile` |
| **e) Docker Multi-Stage & Compose** | [`Dockerfile`](Dockerfile) (builder → production alpine non-root + `HEALTHCHECK`), [`docker-compose.yml`](docker-compose.yml), [`nginx/nginx.conf`](nginx/nginx.conf) |
| **f) Monitoring Prometheus & Grafana** | [`monitoring/prometheus/prometheus.yml`](monitoring/prometheus/prometheus.yml), [`alert.rules.yml`](monitoring/prometheus/alert.rules.yml) (5 alert), [`alertmanager.yml`](monitoring/alertmanager/alertmanager.yml), Grafana dashboard 8 panel di [`monitoring/grafana/provisioning/`](monitoring/grafana/provisioning/) |
| **g) Logging ELK Stack** | [`docker-compose.elk.yml`](docker-compose.elk.yml), [`elk/logstash/pipeline/logstash.conf`](elk/logstash/pipeline/logstash.conf), [`elk/filebeat/filebeat.yml`](elk/filebeat/filebeat.yml), [`elk/kibana/dashboard.ndjson`](elk/kibana/dashboard.ndjson), [`elk/kibana/alert-rule.json`](elk/kibana/alert-rule.json) |

---

## Menjalankan Proyek Secara Lokal (Step-by-Step)

### 1. Prasyarat
- Node.js 20+ (direkomendasikan 22)
- Docker & Docker Compose v2+
- Opsional: Jenkins, SonarQube, Grafana, Prometheus, Alertmanager, ELK (sudah terpasang di host)

### 2. Pengujian Aplikasi & Coverage Lokal
```bash
npm install
npm run lint
npm run test:ci   # Fails jika coverage < 70%
npm run build
```

### 3. Build Multi-Stage & Verifikasi Ukuran Image
```bash
docker build --target builder -t nutech-ecommerce:builder .
docker build --target production -t nutech-ecommerce:1.0.0 .
docker images nutech-ecommerce
```

### 4. Menjalankan Stack Utama (App, DB, Nginx, Nginx Exporter, Prometheus)
```bash
cp .env.example .env
# Edit JWT_SECRET, DB_PASSWORD, SEED_ADMIN_PASSWORD di .env
docker compose up -d
docker compose ps
```
Akses:
- **Storefront NuTech:** http://localhost:8080
- **Health Check:** http://localhost:8080/health
- **Metrics Prometheus:** http://localhost:8080/metrics
- **Prometheus UI:** http://localhost:9090

### 5. Menjalankan Stack Monitoring & ELK (opsional jika belum berjalan)
```bash
# Monitoring tambahan (Grafana, Alertmanager, node-exporter, cAdvisor)
docker compose -f docker-compose.monitoring.yml up -d

# ELK Stack (Elasticsearch single-node, Logstash, Kibana, Filebeat)
docker compose -f docker-compose.elk.yml up -d
```
Verifikasi indeks Elasticsearch:
```bash
curl http://127.0.0.1:9200/_cat/indices?v
```

### 6. Menjalankan Ansible Playbook (Idempotent)
```bash
ansible-playbook ansible/provision.yml -i ansible/inventory/staging/hosts.yml --vault-password-file ansible/.vault_pass
ansible-playbook ansible/deploy.yml -i ansible/inventory/staging/hosts.yml --vault-password-file ansible/.vault_pass
```

> **Penting:** File `ansible/.vault_pass` di-ignore oleh `.gitignore` dan tidak pernah di-commit ke GitHub. Simpan password Vault di secret manager / Jenkins Credentials (`ansible-vault-pass`).

---

## Cara Men-Trigger Pipeline CI/CD

1. **GitHub Actions:** Otomatis berjalan saat `push` ke `main`, `develop`, `feature/*`, `hotfix/*` atau saat Pull Request dibuka ke `main`/`develop`.
2. **Jenkins Pipeline:**
   - Buat **Multibranch Pipeline** di Jenkins (`http://localhost:8081`) yang mengarah ke repository GitHub ini.
   - Tambahkan Jenkins Credentials:
     - `sonarqube-token` (Secret text dari SonarQube)
     - `ansible-vault-pass` (Secret file berisi password Ansible Vault)
     - `discord-webhook-url` (Secret text URL webhook Discord/Slack untuk notifikasi)
   - Push ke `develop` atau buat PR ke `main` — webhook (melalui `smee` / ngrok) akan memicu pipeline secara otomatis.

Lihat dokumentasi lengkap di folder [`docs/`](docs/):
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md)
- [`docs/SECURITY_REPORT.md`](docs/SECURITY_REPORT.md)
- [`docs/MANUAL_SETUP.md`](docs/MANUAL_SETUP.md)

# Tugas Teknis #9 — `rifkimujahidina-creator` (Observability & ELK Logging Engineer)

- **Komponen UAS:** f) Monitoring Prometheus–Grafana & g) Manajemen Log ELK Stack
- **Branch kerja:** `feature/observability-elk`
- **File fokus:** `src/metrics/prometheus.js`, `src/routes/health.js`, `monitoring/prometheus/alert.rules.yml`, `monitoring/grafana/provisioning/dashboards/nutech-ecommerce.json`, `elk/logstash/pipeline/logstash.conf`, `docs/DEMO_GUIDE.md`

---

## 0. Setup Awal

```bash
git clone https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git
cd nutech-kelompok9-ecommerce
git config --local user.name "kim yeza"
git config --local user.email "EMAIL_GITHUB_TERVERIFIKASI_KAMU"

git checkout develop
git pull origin develop
git checkout -b feature/observability-elk
npm install
```

---

## 5 Commit Bermakna (Kerjakan Berurutan)

### Commit 1 — Metrik `nutech_db_up` Gauge & `ecommerce_order_errors_total`
- **File:** `src/metrics/prometheus.js`, `src/routes/health.js`, `src/services/orderService.js`
- **Detail teknis:**
  - Di `src/metrics/prometheus.js`, tambahkan:
    - `dbUpGauge` (`Gauge`, name: `nutech_db_up`, help: `Database connectivity status (1=up, 0=down)`)
    - `orderErrorsTotal` (`Counter`, name: `ecommerce_order_errors_total`, labelNames: `['reason']`)
  - Di `src/routes/health.js`, set `metrics.dbUpGauge.set(1)` saat query `SELECT 1` sukses dan `0` saat gagal.
  - Di `src/services/orderService.js`, naikkan `metrics.orderErrorsTotal.inc({ reason: err.code || 'UNKNOWN' })` pada blok `catch`.
- **Verifikasi:** `npm run lint && npm run test:ci`
- **Commit:**
  ```bash
  git add src/metrics/prometheus.js src/routes/health.js src/services/orderService.js
  git commit -m "feat(metrics): add nutech_db_up gauge and order error counter"
  ```

### Commit 2 — Tambahkan `runbook_url` & Rapikan Severity di `alert.rules.yml`
- **File:** `monitoring/prometheus/alert.rules.yml`
- **Detail teknis:** Pada ke-5 alert rule wajib (`ServiceDown`, `HighCPUUsage`, `HighMemoryUsage`, `DiskSpaceCritical`, `HighHTTPErrorRate`), tambahkan anotasi:
  ```yaml
  runbook_url: "https://github.com/imadezzatf/nutech-kelompok9-ecommerce/blob/main/docs/DEMO_GUIDE.md"
  ```
- **Verifikasi:**
  ```bash
  docker run --rm --entrypoint promtool -v "${PWD}/monitoring/prometheus:/etc/prometheus" prom/prometheus:latest check rules /etc/prometheus/alert.rules.yml
  ```
- **Commit:**
  ```bash
  git add monitoring/prometheus/alert.rules.yml
  git commit -m "feat(prometheus): add runbook_url annotations to all alert rules"
  ```

### Commit 3 — Tambahkan Row Bisnis (Orders & Revenue) di Grafana Dashboard
- **File:** `monitoring/grafana/provisioning/dashboards/nutech-ecommerce.json`
- **Detail teknis:** Pertahankan **seluruh 8 panel wajib**, lalu tambahkan 2 panel stat di baris bawah (`y: 24`):
  - Panel 9: `ecommerce_orders_total` (*Total Completed Orders*)
  - Panel 10: `ecommerce_revenue_idr_total` (*Total Revenue (IDR)*)
- **Verifikasi:** validasi JSON dengan `node -e "JSON.parse(require('fs').readFileSync('monitoring/grafana/provisioning/dashboards/nutech-ecommerce.json','utf8')); console.log('JSON OK')"`
- **Commit:**
  ```bash
  git add monitoring/grafana/provisioning/dashboards/nutech-ecommerce.json
  git commit -m "feat(grafana): add business KPI panels for orders and revenue"
  ```

### Commit 4 — Perkaya Filter Logstash (`upstream_response_time` & Tag Error HTTP)
- **File:** `elk/logstash/pipeline/logstash.conf`
- **Detail teknis:**
  - Perluas pola Grok Nginx agar ikut menangkap field `rt`, `uct`, `uht`, dan `urt` (`upstream_response_time:float`).
  - Tambahkan kondisi:
    ```text
    if [status_code] and [status_code] >= 400 {
      mutate { add_tag => ["http_error"] }
    }
    ```
  - Pastikan output tetap terpisah ke `nginx-logs-%{+YYYY.MM.dd}` dan `app-logs-%{+YYYY.MM.dd}`.
- **Commit:**
  ```bash
  git add elk/logstash/pipeline/logstash.conf
  git commit -m "fix(elk): parse Nginx upstream timing and tag HTTP 4xx/5xx logs"
  ```

### Commit 5 — Lengkapi Query KQL & Bukti Verifikasi ELK di `docs/DEMO_GUIDE.md`
- **File:** `docs/DEMO_GUIDE.md`
- **Detail teknis:** Tambahkan bagian referensi cepat demo:
  - Perintah `curl http://127.0.0.1:9200/_cat/indices?v`
  - Contoh KQL filter Kibana untuk status error (`status_code >= 400`, `level: "ERROR" OR level: "WARN"`)
  - Skenario uji alert `ServiceDown` (`docker compose stop app` → tunggu >1 menit → cek Alertmanager → `docker compose start app`) dan cara memicu log error >10 entri dalam 5 menit untuk Kibana Alert.
- **Commit:**
  ```bash
  git add docs/DEMO_GUIDE.md
  git commit -m "docs(demo): add KQL queries and live alert simulation checklist"
  ```

---

## Push & Pull Request ke `develop`

```bash
git push -u origin feature/observability-elk
gh pr create --base develop --head feature/observability-elk --title "feat(observability): db gauge, Grafana KPIs, Logstash tags, and ELK guide"
```

---

## Persiapan Tanya Jawab Individual (Bobot 20%)
1. **Jelaskan 3 bagian wajib di `logstash.conf`.** → `input` (Beats port 5044), `filter` (Grok pattern untuk Nginx access log & JSON parsing untuk Docker app log), dan `output` (Elasticsearch indeks terpisah `nginx-logs-*` & `app-logs-*`).
2. **Bagaimana Filebeat tahu container mana yang harus di-scrape?** → Melalui Docker autodiscover yang memfilter label `co.elastic.logs/enabled: "true"` di `docker-compose.yml`.
3. **Sebutkan 8 panel wajib Grafana dan 5 aturan alert Prometheus.** → Panel: uptime, CPU/container, memory/container, disk I/O, HTTP req/s, error 4xx/5xx, latency p50/p95/p99, active connections. Alert: `ServiceDown`, `HighCPUUsage`, `HighMemoryUsage`, `DiskSpaceCritical`, `HighHTTPErrorRate`.

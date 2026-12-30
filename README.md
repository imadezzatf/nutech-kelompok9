# NuTech Digital E-Commerce — DevSecOps Capstone (Kelompok 9)

[![CI Pipeline](https://github.com/imadezzatf/nutech-kelompok9-ecommerce/actions/workflows/ci.yml/badge.svg)](https://github.com/imadezzatf/nutech-kelompok9-ecommerce/actions)

Platform e-commerce **NuTech Store** berbasis **Node.js (Express) + PostgreSQL** yang dilengkapi pipeline **DevSecOps end-to-end** sesuai spesifikasi UAS **KBTI210102 — DevOpsSec**.

> **Catatan Repository:** Repository ini (`nutech-kelompok9-ecommerce`) dibuat terpisah dari `nutech-kelompok9` (Helpdesk Django+Vue) agar proyek lama tidak terganggu.

---

## Tim Pengembang (Kelompok 9)

| No | Nama Lengkap | NIM | GitHub Username | Peran Teknis |
|---|---|---|---|---|
| 1 | Imad Ezzat Fanany | 0110225137 | `@imadezzatf` | Repository Lead & GitFlow Governance |
| 2 | Akmal Aditya Lokananta | 0110225115 | `@akmaladitya615-lab` | Backend API & Database Engineer |
| 3 | Alfaris Bahtiar | 0110225077 | `@Allfar2516` | Frontend UI/UX Engineer |
| 4 | Azi Syahrijal | 0110225128 | `@azisyahrijal8-dot` | QA & Automated Testing Engineer |
| 5 | Freeze AD Kaban | 0110225124 | `@FaeyDev` | CI/CD Jenkins & GitHub Actions Engineer |
| 6 | Tengku Erlangga Athallah | 0110225136 | `@Linomoney` | DevSecOps & SAST Engineer |
| 7 | Maulana Abdul Aziz | 0110225107 | `@maulanaabdulaziz` | Configuration Management (Ansible & Vault) Engineer |
| 8 | Muhammad Raihan Avandi | 0110225139 | `@raihanavandi25-pixel` | Containerization & Reverse Proxy Engineer |
| 9 | Rifki Mujahidin Al-Ghazali | 0110225054 | `@rifkimujahidina-creator` | Observability & Logging Engineer |

Panduan kontribusi dan detail tugas per anggota:
- [`CONTRIBUTING.md`](CONTRIBUTING.md)
- [`docs/tasks/README.md`](docs/tasks/README.md)

## Aturan Branch Protection

Aturan berikut berlaku untuk branch `main` dan `develop`:
- Wajib melalui **Pull Request** (*no direct push* & *no force push*).
- Minimal **1 reviewer** approval sebelum merge.
- Seluruh status checks CI wajib hijau (`Test & Coverage (Node 22)`, `Docker Multi-Stage Build & Trivy Scan`, `Gitleaks Secret Scan`).
- Gunakan **Create a merge commit** (bukan *squash*) agar histori commit ≥5 tiap anggota tetap utuh dan mudah diaudit.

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
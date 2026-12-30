# Konfigurasi Manual & Checklist Eksternal

Hal-hal berikut memerlukan akses eksternal/UI/keputusan tim sehingga perlu diselesaikan secara manual:

1. **Branch Protection Rules (GitHub UI / API)**
   - Aktifkan protection rule pada `main` dan `develop`:
     - Require a pull request before merging (`Required approving reviews: 1`)
     - Require status checks to pass (`Test & Coverage (Node 22)`, `Docker Multi-Stage Build & Trivy Scan`, `Gitleaks Secret Scan`)
     - Block direct pushes & force pushes
   - *Catatan:* Repo baru sengaja dibiarkan tanpa `enforce_admins` sampai anggota kelompok lain sudah ditambahkan sebagai collaborator agar PR dapat di-approve.

2. **Kontribusi Anggota Kelompok (Requirement PDF)**
   - PDF mensyaratkan **7–9 mahasiswa** dan **minimal 5 commit bermakna per anggota** (bukan merge commit). Undang seluruh anggota kelompok ke repo `imadezzatf/nutech-kelompok9-ecommerce` agar masing-masing melakukan commit dengan akun Git masing-masing.

3. **Jenkins Credentials & Webhook**
   - Buka Jenkins (`http://localhost:8081`) → *Manage Jenkins → Credentials* dan tambahkan:
     - `sonarqube-token` (Secret text — generate dari SonarQube → My Account → Security)
     - `ansible-vault-pass` (Secret file — isi dari file lokal `ansible/.vault_pass`)
     - `discord-webhook-url` (Secret text — URL webhook Discord/Slack kelompok)
   - Buat job **Multibranch Pipeline** yang mengarah ke `https://github.com/imadezzatf/nutech-kelompok9-ecommerce.git`.
   - Di GitHub → *Settings → Webhooks*, tambahkan URL `smee.io` yang diteruskan oleh container `smee` ke `http://jenkins:8080/github-webhook/`.

4. **SonarQube Quality Gate & Token**
   - Login ke SonarQube (`http://localhost:9000`), buat project key `nutech-kelompok9-ecommerce`.
   - Atur Quality Gate dengan kondisi:
     - New Bugs (`BLOCKER`/`CRITICAL`) = 0
     - Coverage on New Code / Overall ≥ 70%
     - Duplicated Lines (%) < 15%
   - Generate token dan simpan di Jenkins Credentials (`sonarqube-token`).

5. **Alertmanager Notification Target (Discord/Slack/Email)**
   - Konfigurasi bawaan mengirim webhook ke `http://host.docker.internal:9999/alerts` agar bisa diuji lokal tanpa membocorkan webhook rahasia.
   - Untuk notifikasi Discord/Slack/Email nyata, mount file secret webhook/SMTP di `monitoring/alertmanager/alertmanager.yml` (jangan commit token ke GitHub).

6. **Kibana Import Dashboard & Alert Rule**
   - Buka Kibana (`http://localhost:5601`) → *Stack Management → Saved Objects → Import*, pilih `elk/kibana/dashboard.ndjson`.
   - Buat rule alert sesuai `elk/kibana/alert-rule.json` di *Stack Management → Rules and Connectors* (aktifkan konektor email/Discord/webhook Anda).

7. **Laporan PDF & Slide Presentasi**
   - Ambil screenshot aktual dari GitHub, Jenkins Console/Stage View, SonarQube Quality Gate, Grafana 8 panel (share link), Prometheus Alertmanager, dan Kibana Dashboard untuk dimasukkan ke laporan PDF & slide presentasi.

8. **cAdvisor di Windows Docker Desktop**
   - Container `gcr.io/cadvisor/cadvisor:v0.49.1` memerlukan akses `/sys` & `/var/lib/docker` dan di Windows Docker Desktop mungkin butuh pull image (~100 MB) — pastikan ruang disk `C:` mencukupi (saat pengecekan awal tersisa ~15 GB / 93% terpakai).

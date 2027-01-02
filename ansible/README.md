# Ansible & Vault Runbook

## Playbooks
- provision.yml: Menyiapkan dependency server & environment dasar.
- preflight.yml: Verifikasi idempotent sebelum deploy (Docker CLI, Docker Compose, disk space /, keberadaan docker-compose.yml).
- deploy.yml: Backup .env.<env> lama ke .env.<env>.prev, render .env baru dari Vault, deploy versi target_version, dan tunggu /health.

## Hierarki Variabel
1. inventory/
2. group_vars/all.yml
3. group_vars/<env>/
4. host_vars/<host>.yml

## Perintah Ansible Vault
    # Lihat isi secret
    ansible-vault view group_vars/staging/vault.yml --vault-password-file .vault_pass

    # Edit secret
    ansible-vault edit group_vars/staging/vault.yml --vault-password-file .vault_pass

    # Rotasi password Vault
    ansible-vault rekey group_vars/staging/vault.yml --vault-password-file .vault_pass

> Jangan pernah commit file .vault_pass ke Git.

## Contoh Output Idempotency (Eksekusi Kedua)
    PLAY RECAP *********************************************************************
    staging-app                : ok=6    changed=0    unreachable=0    failed=0

# Portabilitas Web Service

Paket ini ditujukan untuk platform yang menyediakan proses Node.js persisten atau container Docker.

## Syarat minimum

- Node.js 20+ (disarankan Node 22 LTS).
- Menjalankan `npm ci` lalu `npm start`.
- Menghormati `PORT` dari penyedia hosting dan mengizinkan bind `0.0.0.0`.
- Filesystem dapat ditulis.
- Persistent disk/volume untuk sesi WhatsApp dan database lokal.
- Proses tidak dihentikan ketika aplikasi idle; jika provider menidurkan Web Service, bot akan terputus.

## Start command

```sh
npm ci --omit=dev
npm start
```

Atau gunakan Dockerfile yang tersedia.

## Environment penting

- `PORT`: diisi otomatis oleh sebagian besar penyedia Web Service.
- `DASHBOARD_PASSWORD`: wajib, minimal 12 karakter.
- `WA_SESSION_PATH`: direktori sesi WhatsApp; arahkan ke persistent volume.
- `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`: backend Supabase. Simpan key hanya pada secret/environment server.
- `TELEGRAM_BOT_TOKEN`: mengaktifkan worker Telegram Bot API dasar.
- `BOT_NAME`, `BOT_PREFIX`, `OWNER_NUMBER`: override konfigurasi.

## Contoh penempatan volume

Arahkan persistent disk ke `/var/data`, lalu set `WA_SESSION_PATH=/var/data/whatsapp-session`. Jika database SQLite juga harus bertahan setelah deploy/restart, mount direktori data proyek yang sesuai sebagai volume persisten. Jangan mount volume pada direktori source yang menimpa file aplikasi.

## Domain

Domain `.com`, `.my.id`, atau domain lain dapat diarahkan ke Web Service melalui DNS dan konfigurasi custom domain milik provider. Domain tidak menyediakan runtime server. Jika provider hanya static hosting/serverless function dengan batas waktu eksekusi singkat, worker WhatsApp/Telegram persisten tidak cocok dijalankan di sana.

## Keterbatasan yang tetap bergantung provider

- Provider harus mengizinkan koneksi keluar ke layanan WhatsApp dan Telegram.
- Persistent volume harus benar-benar terpasang dan dapat ditulis.
- Provider mungkin memiliki batas RAM, CPU, durasi koneksi, atau kebijakan idle.
- Pairing WhatsApp perlu diuji pada provider tujuan; domain sendiri tidak menjamin pairing.
- Termux/Android versi lama mungkin gagal membangun dependency native. Docker/Linux server lebih konsisten.

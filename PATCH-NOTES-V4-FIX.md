# Patch Notes — DAFZZ BOT V4

## Perubahan

1. Dashboard API kini mewajibkan `DASHBOARD_PASSWORD` minimal 12 karakter, membatasi percobaan login, dan memeriksa password dengan perbandingan waktu-konstan.
2. Operasi tulis dashboard tidak lagi diblokir hanya karena server berjalan pada hosting. Akses dilakukan setelah password owner lolos.
3. CRUD Supabase di dashboard menggunakan `SUPABASE_SERVICE_ROLE_KEY` hanya di server. Jika service role tidak tersedia, dashboard hanya baca. CRUD umum mendukung primary key `id` atau `key`; SQL bebas tetap dimatikan.
4. `WA_SESSION_PATH` digunakan oleh engine WhatsApp utama serta menu pembersihan/runtime yang terkait.
5. `.env` dimuat sebelum konfigurasi dan variabel `BOT_NAME`, `BOT_PREFIX`, `OWNER_NUMBER`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `DASHBOARD_ENABLED`, dan `DASHBOARD_PORT` mengungguli `config.js`/`local.config.js`.
6. Worker Telegram Bot API polling dasar diaktifkan saat token tersedia: validasi `getMe`, polling `getUpdates`, dan perintah `/start`, `/help`, `/ping`, `/status`.
7. Sinkronisasi status WhatsApp/Telegram dan konfigurasi dasar ke Supabase tetap menggunakan key backend.
8. Panduan portabilitas Web Service/container ditambahkan. Persistent volume tetap diperlukan untuk sesi/data lokal.

## Verifikasi lokal

- `npm test`: 11/11 lulus.
- `npm run check`: 518 file JavaScript lolos pemeriksaan sintaks.

## Batas verifikasi

- QR/pairing WhatsApp tidak diuji dengan nomor/akun nyata.
- Telegram worker belum diuji memakai token bot nyata; worker ini adalah Telegram Bot API, bukan login/pairing akun Telegram pribadi.
- Sinkronisasi Supabase belum diuji ke proyek Supabase pengguna karena kredensial proyek tidak disediakan.
- Operasi CRUD Supabase hanya mengedit tabel dengan primary key `id` atau `key`; operasi SQL bebas sengaja tidak dibuka.
- Hosting selain lingkungan uji belum dideploy. Kompatibilitas aktual bergantung pada dukungan Node.js, port, filesystem, koneksi keluar, dan persistent volume provider.
- Fitur seluruh plugin V3 tidak otomatis dipindah ke Telegram atau disimpan seluruhnya ke Supabase. SQLite tetap menjadi database runtime utama untuk bagian lama yang memang menggunakannya.

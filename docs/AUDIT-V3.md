# Audit Source V3 untuk DAFZZ BOT V4

## Ringkasan pemeriksaan

- Arsip sumber terbaca: 593 entri ZIP, sekitar 6,26 MB data tidak terkompresi.
- Runtime pemeriksaan: Node.js v22.16.0.
- `npm test`: 11/11 lulus setelah patch dashboard/environment.
- `npm run check`: pemeriksaan sintaks 518 file JavaScript lulus.
- `package.json`: ESM, Node >=20, entry `index.js`, package asal `dafzz-bot` v5.5.1.

## Peta komponen dan keputusan

| Komponen | File sumber | Temuan | Keputusan V4 |
|---|---|---|---|
| Entry point | `index.js` | Menjalankan startup bot, database lokal, updater Zapo, lalu dashboard | Pertahankan; jangan ubah urutan startup tanpa uji regresi |
| Konfigurasi | `config.js` | Konfigurasi bot lama termasuk nomor bot, always-online, dashboard | Pertahankan; BOT_NAME/BOT_PREFIX/OWNER_NUMBER/Telegram/dashboard di-override oleh environment setelah local.config.js |
| Teks bot | `strings.js` | Kumpulan pesan bot | Pertahankan |
| Auto-resbot | `autoresbot.js` | Sistem autoresbot lama | Pertahankan |
| WhatsApp | `lib/connection.js`, `lib/zapo/*` | Engine yang digunakan adalah `zapo-js`, dengan lapisan kompatibilitas dan pengelolaan sesi | Pertahankan; bukan Baileys murni. QR/pairing harus diuji nyata sebelum dinyatakan siap |
| Telegram | `lib/telegramBackup.js`, `lib/telegramWorker.js` | Backup Telegram dan worker Bot API polling dasar (`getMe`, `getUpdates`, `/start`, `/help`, `/ping`, `/status`) | Worker Bot API tersedia terpisah dari plugin WhatsApp; bukan pairing akun Telegram pribadi dan belum diuji dengan token nyata |
| Plugin | `plugins/` | 369 file JavaScript ditemukan | Pertahankan semua; tidak ada penghapusan otomatis |
| Handler | `handle/` | 30 file JavaScript ditemukan | Pertahankan |
| Library | `lib/` | 79 file JavaScript ditemukan pada pemeriksaan hitung folder | Pertahankan; audit dependensi per fitur lanjutan |
| Database lokal | `database/`, `lib/database.js` | SQLite digunakan oleh bot untuk data runtime | Pertahankan; Supabase tidak boleh menggantikan SQLite tanpa migrasi teruji |
| Dashboard | `dashboard/` | Sudah ada 7 menu navigasi. API memakai prefix `/api`; akses hosting dibatasi read-only | Pertahankan; fitur tulis jarak jauh belum tersedia dan perlu autentikasi/otorisasi owner |
| Supabase | `dashboard/routes/database.js` | Browser database memakai PostgREST; server dapat memakai service role hanya di backend. Sinkronisasi status/config operasional berjalan melalui `lib/supabaseSync.js` | Belum semua data dashboard/plugin disimpan di Supabase; SQLite lokal tetap digunakan untuk runtime |
| Pengujian | `test/quality.test.js` | 11 tes kualitas | Pertahankan dan perlu tambah tes integrasi |

## Risiko dan batasan penting

1. **Pairing WhatsApp:** source menggunakan `zapo-js`; belum dilakukan pairing akun nyata. Jangan menyatakan QR/pairing berhasil hanya dari pemeriksaan sintaks.
2. **Telegram:** source yang ditemukan berhubungan dengan backup Telegram. Telegram memakai Bot API polling (`getMe`, `getUpdates`) dan command Telegram sendiri. Ini bukan koneksi akun Telegram pribadi; pengujian token nyata masih diperlukan.
3. **Supabase:** skema V4 disediakan, tetapi dashboard lama belum otomatis menulis status/log/session ke skema tersebut.
4. **Autentikasi dashboard:** dashboard memerlukan `DASHBOARD_PASSWORD` minimal 12 karakter. Gunakan HTTPS. Operasi database memerlukan `SUPABASE_SERVICE_ROLE_KEY` di secret server, bukan di browser.
5. **Termux:** `package.json` masih memiliki dependency native/berat sebagai dependency utama. Mengubah semuanya menjadi optional tanpa mengubah semua import dapat membuat startup gagal; karena itu tidak dilakukan secara membabi buta.
6. **Sesi Render:** sesi WhatsApp dapat diarahkan lewat `WA_SESSION_PATH`; tetap perlu persistent disk/volume pada hosting agar tidak hilang saat instance diganti.
7. **Worker terpisah:** source saat ini belum memiliki mode worker/dashboard yang lengkap dan independen sesuai rancangan V4.

## Keputusan

Semua plugin dan handler lama dipertahankan. Tidak ada engine WhatsApp yang diganti. Skema Supabase, template environment, dokumentasi dasar, dan paket script-only disiapkan. Fitur yang belum ada ditandai sebagai belum diimplementasikan, bukan dibuat sebagai tombol palsu.

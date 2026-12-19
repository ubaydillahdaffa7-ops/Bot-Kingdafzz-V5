# Catatan Perbaikan RESBOT MD 5.5.1

## Perubahan utama
- Menghapus halaman login, endpoint login, menu ganti password, modul autentikasi dashboard, dan pengaturan `DASHBOARD_PASSWORD`.
- Dashboard tetap memakai tampilan dan halaman yang sudah ada. Jika dashboard diakses melalui jaringan (bukan loopback), API dibatasi ke ringkasan status/profil; API file, konfigurasi, database, log, dan seluruh operasi perubahan tidak dibuka tanpa login. Akses loopback lokal tetap dapat mengelola dashboard dengan header anti-CSRF khusus.
- Memperketat `safeResolve()` untuk menolak traversal, path absolut, karakter NUL, dan symlink yang mengarah ke luar folder proyek.
- Memperbaiki generator matematika dengan operasi eksplisit dan `BigInt`, sehingga tidak memakai `new Function`, pembagian tidak nol dan selalu bulat, serta angka besar akurat.
- Menghapus alias umum `tebak` dari permainan individual yang bertabrakan dan menambahkan `.tebak` sebagai daftar perintah permainan.
- Menonaktifkan auto-update `zapo-js` secara default; dapat diaktifkan dengan `AUTO_UPDATE_ZAPO=true`.
- Memperbaiki pemasangan dependensi: tidak memakai shell, menangani error proses, membaca versi paket yang benar, dan mem-parsing nama paket berscope dengan benar.
- Menambahkan `.gitignore`, pemeriksaan sintaks, tes kualitas, dan dokumentasi.

## Pemeriksaan
- `npm run check`: lulus, 514 file JavaScript.
- `npm test`: lulus, 9 dari 9 tes.
- Database SQLite sumber tidak disertakan dalam arsip hasil; database kosong akan dibuat ulang saat bot dijalankan.

## Batas pengujian
- Belum menjalankan integrasi penuh WhatsApp, koneksi QR/pairing, atau startup bot karena dependensi proyek belum dipasang di lingkungan pemeriksaan.
- Belum deploy ke hosting.

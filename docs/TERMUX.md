# Termux (Android)

## Mode dasar

```sh
pkg update && pkg upgrade -y
pkg install nodejs git python make clang -y
node -v
```

Gunakan Node.js 20 atau lebih baru. Ekstrak folder proyek, masuk ke foldernya, lalu jalankan `npm install`.

**Penting:** source V3 masih memerlukan beberapa dependency native/berat (termasuk SQLite/native image/media). Mode `npm install --omit=optional` belum dijamin bisa menjalankan semua fitur karena dependency tersebut belum dipisahkan aman menjadi optional. Jika instalasi gagal, jangan hapus dependency secara manual; simpan pesan error untuk diperbaiki per paket. RAM/storage HP terbatas dapat membatasi fitur media.

Jalankan `npm start`. Dashboard lokal mengikuti konfigurasi host/port di `config.js`; jangan expose dashboard ke jaringan publik tanpa autentikasi.

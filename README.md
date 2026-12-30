# syarifmaulana.vercel.app (v2: Porto + Links + Blog)

Tiga kebutuhan dalam satu repo *zero-build* (tanpa `npm install` atau build step):
- `/` (`index.html`) — Portofolio, ringkasan profil, cuplikan tulisan terbaru, & kontak.
- `/links` (`links/index.html`) — Halaman *link-in-bio* mobile-first (tombol salin URL & share).
- `/blog` (`blog/index.html`) — Arsip & pembaca artikel Markdown dengan pencarian serta filter tag.

## Cara Mengedit
1. **Profil, proyek, isi `/links`, dan mode kontak:** cukup edit `config.js`.
2. **Menambah artikel blog:** buat file `.md` baru di `posts/`, lalu daftarkan entrinya di `posts/index.json`.

## Tes Lokal
Halaman `/blog` memakai `fetch()` untuk membaca file `.md` di `posts/`, sehingga membuka file lewat `file://` akan diblokir browser. Jalankan server lokal singkat dari folder proyek:
```bash
python -m http.server 8000
```
lalu buka `http://localhost:8000/`, `http://localhost:8000/links/`, dan `http://localhost:8000/blog/`.

## Catatan Teknis
- Folder `links/index.html` dan `blog/index.html` dipakai agar rute `/links` dan `/blog` mulus di Vercel (`cleanUrls: true`, `trailingSlash: false`) maupun static host lain.
- Jika memakai Supabase di `config.js`, request hanya mengirim header `apikey` dengan `sb_publishable_...` (bukan `Authorization: Bearer ...` dan jangan pernah taruh `sb_secret_...`).
- Drag-and-drop web GitHub biasanya melewatkan `.github/` dan `.gitignore`; buat manual jika ingin memakai workflow keep-alive.

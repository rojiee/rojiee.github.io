# rojiee.github.io

Showcase game Roblox oleh rojiee: https://rojiee.pages.dev

## Auto-update

Setiap 6 jam, GitHub Actions menjalankan `scripts/update-games.mjs`. Ia mengambil nama game, had pemain dan gambar dari Roblox, kemudian commit kalau ada perubahan. Untuk kemas kini segera: tab Actions > Update games from Roblox > Run workflow.

Penerangan dan genre setiap game ditulis sendiri dalam `index.html`.

## Tambah game

1. Salin satu blok `<article class="game ...">` dalam `index.html`. Tukar `id`, `data-place` (nombor dalam link game), teks, nombor dalam nama fail gambar, dan nombor giliran (/05).
2. Salin satu `<li>` dalam `<ul class="cases">` di bahagian atas.
3. Tukar ayat "Four full games". Kalau gambar dalam kotak terpotong, tambah `object-position` untuk game itu dalam `style.css`.
4. Jalankan workflow di atas supaya gambar dimuat turun.

`data-thumb="2"` menjadikan gambar kedua di page Roblox sebagai gambar utama.

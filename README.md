# rojiee.github.io

Showcase game Roblox oleh rojiee: https://rojiee.pages.dev

## Auto-update

Setiap 6 jam, GitHub Actions menjalankan `scripts/update-games.mjs`. Ia mengambil nama game, had pemain dan gambar dari Roblox, kemudian commit kalau ada perubahan. Untuk kemas kini segera: tab Actions > Update games from Roblox > Run workflow.

Penerangan dan genre setiap game ditulis sendiri dalam `index.html`.

## Tambah game

1. Salin satu blok `<article class="game ...">` dalam `index.html`. Tukar `id`, `data-place` (nombor dalam link game), teks, dan nombor dalam nama fail gambar.
2. Tambah satu pautan dalam `<nav class="lineup">` di bahagian atas.
3. Tambah satu baris warna di bahagian atas `style.css`.
4. Jalankan workflow di atas supaya gambar dimuat turun.

`data-thumb="2"` menjadikan gambar kedua di page Roblox sebagai gambar utama.

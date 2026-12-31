# rojiee.github.io

Katalog game Roblox oleh rojiee: https://rojiee.pages.dev

## Auto-update

Setiap 6 jam, GitHub Actions menjalankan `scripts/update-games.mjs`. Ia mengambil nama game, had pemain, visits, likes, gambar game dan gambar profil dari Roblox, kemudian commit kalau ada perubahan. Untuk kemas kini segera: tab Actions > Update games from Roblox > Run workflow.

Teks dan genre setiap game ditulis sendiri dalam `index.html`. `assets/preview.jpg` ialah gambar yang keluar bila link dikongsi; ia tidak dikemas kini secara automatik.

## Status langsung

`functions/stats.js` berjalan di Cloudflare Pages (alamat `/stats`) dan memberi jumlah pemain, visits dan likes terkini, disimpan 60 saat. Kalau ia gagal, laman tunjuk angka daripada auto-update. Game baharu dalam `index.html` disertakan secara automatik.

`functions/avatar.js` (alamat `/avatar`) memberi gambar profil Roblox terkini, disimpan 5 minit, supaya outfit baharu terus nampak.

## Link terus ke satu game

Tambah nama selepas `#`, contohnya https://rojiee.pages.dev/#warung-kita

## Tambah game

1. Salin satu blok `<article class="game">` dalam `index.html`. Tukar `id`, `data-place` (nombor dalam link game), teks, link dan nombor dalam nama fail gambar.
2. Jalankan workflow di atas supaya gambar dimuat turun.

`data-thumb="2"` menjadikan gambar kedua di page Roblox sebagai gambar utama.

## Latar video

`assets/background.mp4` (desktop) dan `assets/background-mobile.mp4` (telefon), dengan gambar pegun `.jpg` untuk setiap satu. Video asal menegak (1080×1920); versi desktop ialah video yang sama, dipusing 90°.

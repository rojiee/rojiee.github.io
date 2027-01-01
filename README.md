# rojiee.github.io

Katalog game Roblox oleh rojiee: https://rojiee.pages.dev

## Auto-update

Setiap jam, GitHub Actions menjalankan `scripts/update-games.mjs`. Ia mengambil nama game, had pemain, visits, likes, gambar game dan gambar profil dari Roblox, kemudian commit kalau ada perubahan. Perubahan visits dan likes sahaja di-commit setiap 6 jam, sebab laman sudah menunjukkannya secara langsung. Untuk kemas kini segera: tab Actions > Update games from Roblox > Run workflow.

Teks empat game pertama ditulis sendiri dalam `index.html`; teks game lain datang dari description di Roblox. `assets/preview.jpg` ialah gambar yang keluar bila link dikongsi; ia tidak dikemas kini secara automatik.

Game disusun ikut jumlah visits, paling banyak di atas. Susunan dikemas kini oleh auto-update dan juga bila laman dibuka.

## Status langsung

`functions/stats.js` berjalan di Cloudflare Pages (alamat `/stats`) dan memberi jumlah pemain, visits dan likes terkini, disimpan 60 saat. Kalau ia gagal, laman tunjuk angka daripada auto-update. Game baharu dalam `index.html` disertakan secara automatik.

`functions/avatar.js` (alamat `/avatar`) memberi gambar profil Roblox terkini, disimpan 5 minit, supaya outfit baharu terus nampak.

## Link terus ke satu game

Tambah nama selepas `#`, contohnya https://rojiee.pages.dev/#warung-kita

## Game baru

Game baru yang public di profil Roblox masuk sendiri, dengan nama, genre, teks dan gambar dari Roblox. Starter place ("rojiee's Place") tidak disertakan.

- Tulis teks sendiri: buang tanda `<!--hook-->` atau `<!--about-->` di sekeliling teks itu, kemudian ubah teksnya.
- Sembunyikan satu game: tambah nombornya dalam `SKIP` di `scripts/update-games.mjs` dan buang blok `<article>` game itu.

`data-thumb="2"` menjadikan gambar kedua di page Roblox sebagai gambar utama.

## Video preview

Game yang ada video preview di page Roblox memainkannya tanpa bunyi bila di-hover (di telefon: bila gambarnya di tengah skrin). Auto-update mengambil 30 saat pertama video itu dan menyimpannya sebagai `assets/video-NOMBOR.mp4`. Video yang ditukar atau dibuang di Roblox turut ditukar atau dibuang di sini.

## Latar video

`assets/background.mp4` (desktop) dan `assets/background-mobile.mp4` (telefon), dengan gambar pegun `.jpg` untuk setiap satu. Debu dalam video asal malap, jadi ia dicerahkan; versi telefon dipusing 90° dan debunya ditambah supaya nampak pada skrin kecil.

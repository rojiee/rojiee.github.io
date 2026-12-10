# Roblox Developer Portfolio

Laman portfolio statik (HTML + CSS + JS), tema hitam-putih gaya editorial dengan
tekstur "film grain", tipografi lebar dan garis aksen menegak bagi setiap projek.

## Fail

| Fail | Fungsi |
|---|---|
| `index.html` | Semua kandungan: nama, about, pengalaman, skill, projek game, kod, contact |
| `style.css` | Rupa laman. Tukar warna di bahagian `:root` paling atas |
| `script.js` | Animasi scroll, kiraan statistik, video YouTube, placeholder gambar |
| `assets/` | Letak gambar anda di sini (senarai nama fail dalam `assets/README.txt`) |

## Cara ubah kandungan

1. Buka `index.html`, cari `YOUR NAME`, `Your Name`, `you@example.com`, `0000000` dan tukar.
2. Setiap game ialah satu blok `<section class="chapter">`. Salin blok itu untuk tambah game.
   Warna garis aksen ditukar di `style="--accent:#ff6a13"`.
3. Nombor statistik ditukar di atribut `data-count="25"`.
4. Video: tukar `data-video="VIDEO_ID"` kepada ID YouTube (bahagian selepas `v=`).
5. Logo: ubah `<symbol id="logo-mark">` dalam `index.html` atau ganti dengan logo anda sendiri.

## Deploy ke GitHub Pages

1. Log masuk ke github.com → **New repository**.
   - Untuk URL `https://USERNAME.github.io/`, namakan repo **`USERNAME.github.io`**.
   - Atau nama lain (cth `portfolio`) → URL jadi `https://USERNAME.github.io/portfolio/`.
2. Upload fail: dalam repo, klik **Add file → Upload files**, seret `index.html`, `style.css`,
   `script.js` dan folder `assets`, kemudian **Commit changes**.

   Atau guna Git:
   ```powershell
   git init
   git add .
   git commit -m "Portfolio pertama"
   git branch -M main
   git remote add origin https://github.com/USERNAME/USERNAME.github.io.git
   git push -u origin main
   ```
3. Pergi ke **Settings → Pages** → *Source*: **Deploy from a branch** → Branch **main** / **(root)** → **Save**.
4. Tunggu 1–2 minit, laman akan hidup di URL yang dipaparkan.

## Pratonton di komputer

```powershell
python -m http.server 5520
```
Kemudian buka http://localhost:5520

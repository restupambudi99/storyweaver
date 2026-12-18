# Story Weaver, EmDash + Cloudflare

Studio React dari kode asal, dijalankan melalui Astro/EmDash pada Workers dengan D1 dan R2. Domain tujuan: https://storyweaver.arenka.biz.id.

## Status implementasi

CMS, adapter password kedua admin, proxy 9Router, dan penyimpanan API key terenkripsi sudah tersedia. Deployment, provisioning admin produksi, domain, dan koneksi MCP klien harus diverifikasi setelah akses akun Cloudflare pemilik domain diberikan.

Login memakai dialog email/password bawaan browser (HTTP Basic lewat HTTPS). Kedua email yang diizinkan: `restupambudi1991@gmail.com` dan `arenkabiz.id@gmail.com`. Password tidak disimpan di repositori; hash PBKDF2 ada di secret `ADMIN_PASSWORD_HASH`. EmDash membuat user dengan role 50 ketika pertama kali autentikasi melalui adapter eksternal.

## Pengembangan

Node 22 atau lebih baru. Jalankan `npm ci`, isi `.dev.vars` dengan `ADMIN_PASSWORD_HASH=salt:hexhash`, lalu `npm run dev`. Hash: PBKDF2 SHA-256, 100000 iterasi, panjang 32 byte. `node --test tests/password.test.ts` memeriksa kedua admin dan penolakan kredensial tidak valid.

`npm run build` membuat CSS lokal dan Worker produksi. `npm run preview` menjalankan hasil produksi pada simulasi Cloudflare. CSS tidak bergantung pada CDN Tailwind.

## Deployment

Login `cf` ke akun pemilik domain sebelum `npm run deploy`. Konfigurasi menggunakan database D1 `storyweaver` dan bucket R2 `storyweaver-media`; tanpa plugin sandbox berbayar. Atur secret `ADMIN_PASSWORD_HASH` pada Worker sebelum membuka login. Secret yang dipakai mengenkripsi API key harus dipertahankan; mengganti secret itu memerlukan input ulang API key tersimpan.

Tambahkan custom domain `storyweaver.arenka.biz.id` pada Worker setelah deploy. Untuk generasi, buka Pengaturan 9Router, isi API key, klik Simpan, muat model, lalu pilih model teks/gambar. API key tidak dikirim kembali ke browser dan tidak disimpan di localStorage. Key opsional dari secret Worker `NINEROUTER_API_KEY` diprioritaskan; jika diatur, ubah lewat Cloudflare.

Upayakan kuota gratis Workers, D1, R2, dan KV; penggunaan di atas batas serta model AI mengikuti tarif layanan masing-masing. Tidak ada jaminan semua model gratis.

## MCP

Endpoint `/_emdash/api/mcp` menggunakan implementasi resmi EmDash, autentikasi bearer token terpisah dari password browser. Contoh Codex, Claude, dan keterangan kompatibilitas Muse ada di [mcp/README.md](mcp/README.md). Belum ada tool MCP khusus untuk menjalankan generasi gambar.

## Catatan kode asal

Versi awal memakai 9Router (OpenAI-compatible) sebagai pengganti Gemini SDK.

- Teks (cerita, adegan, prompt dialog): `POST /v1/chat/completions`
- Gambar keyframe dengan foto referensi karakter: `POST /v1/images/generations` (foto dikirim lewat `image` dan `images[]`)
- Daftar model: `GET /v1/models` dan `GET /v1/models/image`

## Petunjuk versi awal (arsip, bukan deployment saat ini)

Butuh Node.js 18+.

```bash
npm install
npm run dev
```

Buka http://localhost:3000, klik **Pengaturan 9Router**, tempel API key, klik **Tes koneksi & muat model**, pilih model teks dan model gambar, lalu **Simpan**.

## Memilih model gambar

Pilih model gambar yang mendukung gambar referensi, misalnya model Gemini "nano-banana", Codex image, atau nanobanana.
Model yang hanya menerima teks (DALL-E, Imagen biasa) tetap membuat gambar, tapi wajah karakter tidak akan mirip foto referensi.

## Soal API key

API key disimpan di localStorage browser Anda (bisa dimatikan lewat centang "Ingat API key") dan dikirim langsung ke endpoint 9Router.
Kalau app ini dipasang di internet, siapa pun yang membuka app tetap harus mengisi key sendiri, kecuali Anda mengisi `VITE_NINEROUTER_API_KEY` saat build (jangan lakukan itu untuk app publik).

## Build

```bash
npm run build   # hasil di folder dist/
```

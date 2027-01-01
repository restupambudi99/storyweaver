# Story Weaver, EmDash + Cloudflare

Studio React dari kode asal, dijalankan melalui Astro/EmDash pada Workers dengan D1 dan R2. Domain tujuan: https://storyweaver.arenka.biz.id.

## Status implementasi

Situs dan CMS sudah aktif pada domain tersebut. Kedua akun admin terverifikasi role 50, akses anonim ditolak. API key 9Router sudah tersimpan di server; generasi nyata masih perlu diuji. Tiga token MCP sudah dibuat setelah persetujuan scope, Codex sudah dikonfigurasi, dan Claude Code melaporkan Connected. Berkas impor Muse tersedia lokal.

Login memakai form aplikasi di `/login`, bukan dialog HTTP Basic browser. Kedua email yang diizinkan: `restupambudi1991@gmail.com` dan `arenkabiz.id@gmail.com`. Password tidak disimpan di repositori; hash PBKDF2 ada di secret `ADMIN_PASSWORD_HASH`. Sesi bertanda tangan berlaku tujuh hari memakai cookie Secure/HttpOnly/SameSite=Lax; rotasi hash password membatalkan sesi lama. Tombol Keluar menghapus cookie perangkat. Permintaan API tanpa sesi menerima JSON 401 tanpa tantangan login browser. EmDash tetap membuat user dengan role 50 melalui adapter eksternal, sedangkan MCP memakai bearer token terpisah.

## Pengembangan

Node 22 atau lebih baru. Jalankan `npm ci`, isi `.dev.vars` dengan `ADMIN_PASSWORD_HASH=salt:hexhash`, lalu `npm run dev`. Hash: PBKDF2 SHA-256, 100000 iterasi, panjang 32 byte. `node --test tests/*.test.ts` memeriksa kedua admin, penolakan kredensial tidak valid, dan alur storyboard/keyframe/regenerasi dengan respons provider tiruan.

`npm run build` membuat CSS lokal dan Worker produksi. `npm run preview` menjalankan hasil produksi pada simulasi Cloudflare. CSS tidak bergantung pada CDN Tailwind.

## Deployment

Login `cf` ke akun pemilik domain sebelum `npm run deploy`. Konfigurasi menggunakan database D1 `storyweaver` dan bucket R2 `storyweaver-media`; tanpa plugin sandbox berbayar. Atur secret `ADMIN_PASSWORD_HASH` pada Worker sebelum membuka login. Secret yang dipakai mengenkripsi API key harus dipertahankan; mengganti secret itu memerlukan input ulang API key tersimpan.

Custom domain `storyweaver.arenka.biz.id` sudah dideklarasikan pada konfigurasi dan terpasang. Untuk generasi, buka Pengaturan 9Router, isi API key, klik Simpan, muat model, lalu pilih model teks/gambar. API key tidak dikirim kembali ke browser dan tidak disimpan di localStorage. Key opsional dari secret Worker `NINEROUTER_API_KEY` diprioritaskan; jika diatur, ubah lewat Cloudflare.

Upayakan kuota gratis Workers, D1, R2, dan KV; penggunaan di atas batas serta model AI mengikuti tarif layanan masing-masing. Tidak ada jaminan semua model gratis.

## MCP

Endpoint `/_emdash/api/mcp` menggunakan implementasi resmi EmDash, autentikasi bearer token terpisah dari password browser. Contoh Codex, Claude, dan keterangan kompatibilitas Muse ada di [mcp/README.md](mcp/README.md). Tool kreatif tersedia: storyweaver_storyboard, storyweaver_generate_image dan storyweaver_flow_prompt; lihat /documentations untuk scope dan alur handoff.

## Catatan kode asal

Versi awal memakai 9Router (OpenAI-compatible) sebagai pengganti Gemini SDK.

- Teks (cerita, adegan, prompt dialog): `POST /v1/chat/completions`
- Gambar keyframe dengan foto referensi karakter: `POST /v1/images/generations` (foto dikirim lewat `image` dan `images[]`)
- Daftar model: `GET /v1/models` dan `GET /v1/models/image`

## Memilih model gambar

Generasi gambar melalui browser dan MCP selalu memprioritaskan GPT (default `cx/gpt-image-2`). Jika provider gagal, server mencoba model Antigravity yang tercantum pada `/v1/models/image`, lalu model lain yang tersedia. Maksimal dua percobaan cadangan dalam batas waktu total 180 detik; dukungan dan kuota provider tetap menentukan keberhasilan. Prompt serta referensi dipertahankan saat berpindah model.

Storyboard dengan cukup adegan tengah menyisipkan dua B-roll objek secara acak sesuai potongan VO. Adegan pertama/terakhir serta adegan bicara yang diminta dipertahankan. B-roll memakai narasi tanpa lip-sync, tidak mengirim foto karakter, dan menghasilkan prompt Flow khusus objek.

Validasi lokal: `node --experimental-strip-types --test tests/*.test.ts` dan `npx tsc --noEmit`. Uji produksi opsional `node scripts/test-broll-live.mjs` memakai token Codex dari `.secrets/mcp.json`, mengonsumsi kuota AI, dan menyimpan storyboard, gambar, serta prompt Flow ke `.secrets/` yang diabaikan Git.

Jika endpoint publik mengembalikan HTML 403 sementara aplikasi 9Router lokal sehat, periksa proxy `/v1/` di server web. Jangan mengganti key berulang kali untuk kesalahan routing. Respons provider 401/403 diteruskan sebagai kesalahan gateway tanpa tantangan login browser. Key Worker `NINEROUTER_API_KEY` mengungguli key terenkripsi D1, sehingga rotasinya harus memperbarui secret Worker juga.

## Script Studio

Menu /script-studio mengintegrasikan generator script dari cadangan pengguna Arenka-Studio-05111f0 (commit sumber 05111f094aac1911a4705402f01c69186e76c8b7). Enam mode dan pembuat prompt dipertahankan, lalu ditambah generasi hasil langsung memakai proxy /api/router dan key server yang sama. Tidak menjalankan configure.mjs, migrasi, worker, autentikasi atau deployment dari arsip; tidak ada perubahan skema D1. Hasil dapat diedit, disalin dan diunduh TXT. Hasil editor belum disimpan otomatis setelah halaman ditutup.

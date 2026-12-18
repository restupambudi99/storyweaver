# AI Story Weaver (9Router)

Versi ulang Story Weaver yang memakai 9Router (OpenAI-compatible) sebagai pengganti Gemini SDK.

- Teks (cerita, adegan, prompt dialog): `POST /v1/chat/completions`
- Gambar keyframe dengan foto referensi karakter: `POST /v1/images/generations` (foto dikirim lewat `image` dan `images[]`)
- Daftar model: `GET /v1/models` dan `GET /v1/models/image`

## Menjalankan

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

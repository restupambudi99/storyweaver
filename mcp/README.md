# MCP Story Weaver

Gunakan endpoint bawaan EmDash `https://storyweaver.arenka.biz.id/_emdash/api/mcp`, transport Streamable HTTP.

Endpoint sudah dideploy. Belum ada token baru yang dibuat. Pembuatan token dengan scope tulis memerlukan persetujuan eksplisit pemilik setelah peninjauan otomatis menolak izin yang belum terperinci.

Usulan penerima: Codex lokal, Claude lokal, dan Muse AI milik pemilik. Masing-masing mendapat token berbeda, disimpan di `.secrets/mcp.json` yang diabaikan Git. Usulan scope tersedia dalam `scripts/provision-mcp.mjs`: konten, media, schema, dan pengaturan (baca/tulis). Skrip belum dijalankan. Jika pemilik memilih akses baca saja, ubah scope sebelum menjalankannya.

Buat personal access token melalui admin EmDash setelah deployment dan login. Pisahkan token tiap klien agar dapat dicabut sendiri. Jangan commit token. Pilih scope sesuai tugas, misalnya content:read, content:write, media:read, media:write, schema:read. Scope admin hanya untuk pengelolaan penuh yang diperlukan.

- Codex: salin `codex.example.toml` ke konfigurasi MCP klien dan isi environment `STORYWEAVER_MCP_TOKEN`.
- Claude: gunakan URL remote MCP tersebut atau contoh JSON untuk klien yang menerima HTTP dan header bearer. Dukungan ekspansi environment bergantung pada klien; isi melalui penyimpanan secret klien.
- Muse AI: masukkan URL dan bearer token yang sama jika versi Muse yang digunakan mendukung Streamable HTTP MCP. Integrasi belum diuji karena produk/versi Muse belum ditentukan.

MCP ini mengelola konten, schema, media dan pengaturan CMS. Generasi gambar 9Router masih melalui aplikasi, bukan tool MCP khusus.

Referensi: https://docs.emdashcms.com/reference/mcp-server/

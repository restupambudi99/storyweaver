# MCP Story Weaver

Gunakan endpoint bawaan EmDash `https://storyweaver.arenka.biz.id/_emdash/api/mcp`, transport Streamable HTTP.

Endpoint sudah dideploy. Pemilik menyetujui pembuatan token pada 18 Desember 2026 setelah rincian penerima dan scope dijelaskan. Tiga token berbeda sudah dibuat dan diuji; masing-masing berhasil membaca daftar 78 tool MCP.

Penerima: Codex lokal, Claude Code lokal, dan Muse AI milik pemilik. Masing-masing mendapat token berbeda, disimpan di `.secrets/mcp.json` yang diabaikan Git. Scope: `content:read`, `content:write`, `media:read`, `media:write`, `schema:read`, `schema:write`, `settings:read`, `settings:manage`. Token dapat dicabut melalui admin EmDash. Skrip `scripts/provision-mcp.mjs` menyimpan token sebelum menguji koneksi dan menggunakan kembali token lokal pada pengulangan.

Buat personal access token melalui admin EmDash setelah deployment dan login. Pisahkan token tiap klien agar dapat dicabut sendiri. Jangan commit token. Pilih scope sesuai tugas, misalnya content:read, content:write, media:read, media:write, schema:read. Scope admin hanya untuk pengelolaan penuh yang diperlukan.

- Codex: sudah terdaftar pada `C:/Users/Meta/.codex/config.toml`. Token berada pada environment pengguna Windows `STORYWEAVER_MCP_TOKEN`. Buka ulang aplikasi Codex agar environment baru terbaca. CLI memverifikasi server enabled dengan transport Streamable HTTP.
- Claude Code: sudah terpasang pada konfigurasi pengguna `C:/Users/Meta/.claude.json` sebagai server HTTP dengan token Claude. Pemeriksaan `claude mcp list` menghasilkan Connected. Konfigurasi Claude Desktop tidak diubah.
- Muse AI: berkas siap impor tersedia pada `.secrets/muse-mcp.json`. Token Muse sudah berhasil mengakses endpoint, tetapi pemasangan ke klien Muse belum diverifikasi karena produk/versi Muse belum ditentukan.

MCP ini mengelola konten, schema, media dan pengaturan CMS. Generasi gambar dan storyboard kini juga tersedia melalui tool kreatif di bawah.

Referensi: https://docs.emdashcms.com/reference/mcp-server/

## Tool kreatif

Endpoint yang sama kini menyediakan storyweaver_storyboard (content:write), storyweaver_generate_image (media:write), dan storyweaver_flow_prompt (content:read). Gunakan tools/list untuk schema parameter. Gambar menerima references berisi name, mimeType dan base64Data (tanpa awalan data URL), maksimal request 12 MB. Hasil imageUrl berupa data URL dan belum disimpan; unggah lewat media CMS lalu teruskan ID aset untuk handoff. Video Flow tetap menggunakan browser. Kuota model berlaku. Uji live: node scripts/test-creative-mcp.mjs (memakai token lokal dan kuota satu storyboard).

## Script Studio untuk Karyo

Tool tambahan: storyweaver_script_generator_get, storyweaver_script_generate, storyweaver_script_draft_get, storyweaver_script_draft_save, storyweaver_script_send_to_weaver. Gunakan content:read untuk membaca dan content:write untuk aksi tulis/generasi. Pemilik draft berasal dari email pemilik token terautentikasi. Alur: generator_get → draft_get → generate → save dengan revision yang dibaca → send_to_weaver dengan revision hasil simpan. Konflik perlu ditinjau, jangan dicoba ulang dengan menimpa otomatis. Handoff mengembalikan URL berumur 24 jam yang dibuka pada akun browser yang sama. Uji live opsional: node scripts/test-script-mcp.mjs; memakai token Muse, satu generasi berkuota dan menyimpan isi draft yang sudah ada tanpa mengubah isinya jika tersedia.

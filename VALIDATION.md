# Pemeriksaan 18 Desember 2026

Checkpoint produksi: https://storyweaver.arenka.biz.id. CMS: /_emdash/admin.

## Bukti yang sudah diperiksa

- Build produksi Astro/EmDash berhasil. Pemeriksaan TypeScript berhasil.
- Tiga tes Node berhasil: kedua admin dan penolakan akun/password salah; header rusak; alur storyboard, gambar dan regenerasi melalui proxy tanpa membawa API key browser. Respons provider pada tes merupakan data tiruan, bukan bukti generasi AI nyata.
- Kedua email admin mendapat respons API 200 dengan role 50 dan disabled=false. Akses anonim studio mendapat 401.
- API key kosong ditolak 400; POST dari origin asing ditolak 403; bearer MCP tidak valid ditolak 401.
- Pemeriksaan source taste menghasilkan 0 FAIL, 1 WARN. WARN animate-pulse dipertahankan hanya untuk indikator proses pembuatan aset.
- Browser produksi diperiksa pada 390, 768 dan 1440 piksel. Tidak ada overflow horizontal. Lebar scroll masing-masing 375 (scrollbar vertikal), 768 dan 1440 piksel.
- Pengukuran DOM menemukan teks pratinjau 2.47:1; warna diubah menjadi slate-300. Screenshot produksi terbaru diperiksa pada ketiga ukuran. Tombol studio yang terlihat memiliki area minimal 44 piksel; label checkbox diberi tinggi 44 piksel.
- Konsol studio pada pengujian desktop tidak menampilkan error JavaScript.

## Catatan klik UI

- Buka CMS: menuju setup EmDash, menyimpan nama situs, kemudian dashboard Administrator.
- Pengaturan 9Router: buka/tutup sesuai keadaan; aria-expanded mengikuti keadaan.
- Lihat/Sembunyikan key: mengganti mode field.
- Simpan dengan field key kosong: menyimpan preferensi model dan menampilkan umpan balik.
- Tes koneksi tanpa key server: menampilkan pesan belum dikonfigurasi, bukan sukses palsu.
- Tulis cerita sendiri: mengganti field ide menjadi textarea cerita; dapat dikembalikan.
- Tambah/Hapus Karakter: baris kedua muncul lalu dapat dihapus; baris terakhir tidak bisa dihapus.
- Bahasa dialog: berganti Indonesia/Inggris. Pakaian referensi: checkbox berganti keadaan.
- Jumlah keyframe: nilai valid 6 diterima. Nilai di bawah minimum 5 dikembalikan ke batas.
- Nama/ide: input berubah dan terlihat; isian uji dibersihkan dengan reload.
- Generate tetap disabled tanpa karakter lengkap. Upload, generasi nyata, editor hasil, salin prompt dan unduhan belum diklik melalui UI karena belum ada API key/model nyata dan foto referensi.

## Gate pengiriman

Status keseluruhan: BELUM SELESAI. Tidak mengklaim Delivery Gate antislop penuh lulus.

Hard Gate: validasi login, origin, input key, states konfigurasi dan responsivitas memiliki bukti di atas. R-35 masih menunggu klik alur generasi nyata dan hasilnya.

Purpose Gate: warna, tipografi, layout dan motion dicatat pada DESIGN.md; tidak membuat aset final, statistik, testimonial atau logo baru.

Liveliness: ENERGY 1 / RHYTHM 1 / MOTION 1. Form cerita dan foto karakter merupakan fokus produk; komposisi asal dipertahankan sesuai pilihan pemilik.

Craftsmanship: state konfigurasi kosong, sedang dimuat dan gagal tersedia. Alur hasil AI memerlukan pengujian akun provider milik pemilik sebelum dinyatakan selesai.

Inspector CDP dari taste tidak dijalankan; pemeriksaan browser menggunakan CUA, snapshot DOM, screenshot dan ukuran viewport. Tidak mengklaim skor inspector.

## Kritik visual, ronde akhir

ROUND 2

Seen in one second: judul Story Weaver dan form studio.

Idea (one sentence): ide serta foto karakter menjadi urutan keyframe dan prompt video.

Live thing: form pengaturan dan storyboard, belum menghasilkan aset nyata tanpa key.

Layout words by section: header=terpusat / settings=panel lipat / story=dua kolom desktop / characters=daftar dengan scroll / results=galeri setelah generasi.

Scores: design 6.5 · usability 7 · creativity 6 · content 6 → overall 6.5 (penilaian visual internal).

Caps applied: tampilan asal dipertahankan; belum menilai hasil AI nyata.

Top three problems (most visible first), each with the screenshot it shows in and the fix:

1. Ponsel: status pengaturan padat. Diperbaiki dengan susunan grid dan teks yang dapat membungkus.
2. Ponsel: tombol hapus karakter terlalu sempit. Diperbaiki menjadi 44 × 44 piksel.
3. Tablet/desktop: teks pratinjau terlalu redup. Diperbaiki menjadi slate-300, lalu screenshot produksi diperiksa ulang.

Tidak ada gambar pihak ketiga, foto bundel atau aset generatif baru yang dipakai. Pratinjau karakter kosong ditandai secara jelas.

## Tertunda

- API key 9Router sudah diisi pemilik dan terdeteksi tersedia pada server. Pengujian generasi nyata belum dilakukan.
- Token MCP sudah disetujui pemilik, dibuat terpisah untuk Codex/Claude/Muse, dan diuji membaca 78 tool per token. Konfigurasi Codex enabled, Claude Code Connected. Token dan berkas impor Muse hanya disimpan lokal dalam lokasi yang diabaikan Git.
- Muse: konfigurasi klien aktual memerlukan dukungan Streamable HTTP pada produk/versi yang digunakan.

## Perbaikan koneksi 9Router

Tanggal kompatibilitas Worker 2026-12-18 memerlukan flag `fetch_redirect_error` agar `redirect: 'error'` diterima runtime. Flag tersebut ditambahkan untuk mempertahankan penolakan redirect yang dapat membawa kredensial ke host lain. Referensi: https://developers.cloudflare.com/workers/configuration/compatibility-flags/#reject-redirects-in-fetch.

Sesudah deploy, `/api/router/models` dan `/api/router/models/image` sama-sama merespons 200: 53 model teks dan 9 model gambar. Tombol Tes koneksi & muat model pada browser juga menampilkan jumlah tersebut, status berubah menjadi Siap, dan pilihan model berhasil disimpan. Belum ada permintaan generasi nyata yang dikirim.

## Perbaikan generasi GPT, 18 Desember 2026

- Model bawaan: cx/gpt-6-luna untuk teks, cx/gpt-image-2.5-flare untuk gambar. Preferensi lama non-GPT dimigrasikan otomatis. Model terverifikasi tersedia pada akun 9Router pengguna.
- GPT Image memakai size:auto agar adapter 9Router memilih edit native, bukan transport Responses lama yang dipilih untuk ukuran eksplisit. Setiap foto hanya dikirim sekali pada images[].
- Accept:text/event-stream diteruskan dari browser sampai 9Router; proxy mempertahankan Content-Type respons. Klien membaca event done/error dan tetap menerima JSON untuk kompatibilitas.
- Pakaian, wajah, ekspresi, tubuh, pencahayaan, warna, aksesori dan latar dikunci pada aturan prompt. Instruksi lama untuk menciptakan pakaian baru dihapus. Foto contact sheet diperlakukan sebagai satu orang dari beberapa sudut.
- Tidak ada jaminan wajah atau piksel identik dari model generatif. UI menyatakan perlunya memeriksa hasil. Belum ada pengujian kemiripan wajah pada foto pemilik.
- Setiap hasil langsung dikirim ke galeri setelah selesai, tanpa menunggu seluruh batch; kontrol edit ditahan sampai batch selesai. Kegagalan semua gambar tetap mengembalikan konteks sehingga adegan dapat dicoba ulang.
- Pemuatan model mengirim dua permintaan, sebelumnya empat. Tidak menambah retry otomatis yang berpotensi mengulang biaya/quota gambar.
- Enam tes berhasil, TypeScript dan build produksi berhasil. Tes mencakup aturan referensi meski flag lama false, ukuran auto, tidak ada referensi duplikat, SSE sukses/error, hasil parsial dan konteks kegagalan.
- Uji produksi nyata: satu referensi PNG putih buatan tes, model cx/gpt-image-2.5-flare, size:auto dan quality:medium; respons HTTP 200 text/event-stream dengan satu gambar dalam 21 detik. Tidak mengirim foto pribadi pengguna. Angka ini satu observasi, bukan jaminan kecepatan batch atau foto lain.
- Klik UI produksi: tes koneksi berhasil (53 teks/9 gambar), model GPT bawaan benar, ukuran native terpilih, aturan referensi tampil tanpa checkbox yang bisa mematikannya, dan Simpan menampilkan konfirmasi.
- Lint taste: 0 FAIL; satu WARN animasi indikator proses yang disengaja. Pemeriksaan end-to-end untuk foto wajah pengguna, salin/unduh hasil melalui UI, dan Delivery Gate penuh masih belum dituntaskan.

Referensi adapter yang diperiksa: https://github.com/decolua/9router/blob/master/open-sse/handlers/imageProviders/codex.js.

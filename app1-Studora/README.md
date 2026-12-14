# SEMESTAR

*Organize Your College Life.*

Semestar (sebelumnya bernama Studora) adalah toko digital yang menjual template produktivitas untuk pelajar dan mahasiswa dalam bentuk spreadsheet (Excel dan Google Sheets). Pembeli tidak perlu membuat akun: pilih produk, isi nama dan email, bayar lewat QRIS, lalu terima akses download yang aman.

**Pengembang:** Mayra Nabila Kinasih (Kelompok 6, Lab Pemrograman)

## Produk (urutan prioritas)

1. TaskFlow
2. GradeFlow
3. MoneyFlow
4. StudyFlow
5. Student Bundle

## Teknologi

Astro 7 (output statis) + Tailwind CSS 4, Cloudflare Pages + Pages Functions (folder `functions/`), D1, R2, Resend, dan Sumopod Managed Payment. Alasan setiap pilihan ada di `docs/keputusan-teknis.md`.

Website contoh: https://semestar.pages.dev

Nama proyek diganti dari Studora ke Semestar (semester + star) di Milestone 4, karena alamat `studora.pages.dev` sudah dipakai orang lain dan ada beberapa aplikasi pelajar lain bernama Studora. Nama folder `app1-Studora` tetap, karena folder ini bagian dari repo kelompok. Logo di `public/brand/` sudah memakai nama Semestar.

## Status

Milestone 7 selesai: keranjang dan form checkout tanpa akun. Template bisa dimasukkan ke keranjang dari halaman detail ("Beli Sekarang" atau "Masukkan Keranjang"); isi keranjang disimpan di browser (localStorage) sehingga tetap ada setelah refresh, dan jumlahnya tampil di tombol Keranjang di header. Halaman `/checkout` berisi form nama dan email yang diperiksa dengan Zod, centang Kebijakan Refund, dan Cloudflare Turnstile (masih kunci uji). Pembayaran QRIS belum ada (Milestone 10): kalau isian benar, halaman menjelaskan bahwa pembayaran belum dibuka, tanpa membuat pesanan. Total harga di browser hanya tampilan; harga resmi dihitung server mulai Milestone 8. Sebelumnya (Milestone 6): beranda dengan hero bergerak, katalog `/template`, dan halaman detail setiap template dengan galeri pratinjau (gambar contoh; tangkapan layar asli di Milestone 13). Halaman yang fiturnya belum dibuat (cek pesanan, isi kebijakan) menampilkan penjelasan "sedang dibuat", jadi tidak ada tautan ke halaman kosong. Website online di https://semestar.pages.dev. Deploy dilakukan manual dari laptop (lihat alasannya di `docs/keputusan-teknis.md`).

### Urutan aman setiap ada perubahan

1. `git pull`, lalu kerjakan perubahan.
2. `npm run build` dan `npm run lint` harus lolos.
3. Commit dan push (hanya isi `app1-Studora`).
4. `npm run deploy` dari folder `app1-Studora`.

Deploy selalu setelah push, karena yang di-upload adalah isi laptop: perubahan yang belum selesai ikut tayang kalau deploy dilakukan lebih dulu.

## Cara menjalankan

Butuh Node.js 22.23 atau lebih baru (versi yang dipakai tercatat di `.node-version`). Semua perintah dijalankan dari folder `app1-Studora`.

| Perintah | Fungsi |
|---|---|
| `npm install` | Memasang semua paket (sekali saja, atau setelah `package.json` berubah) |
| `npm run dev` | Menjalankan website di http://localhost:4321 (tanpa folder `functions/`) |
| `npm run build` | Membuat versi siap online di folder `dist/` |
| `npm run pages:dev` | Menjalankan hasil build beserta `functions/` seperti di Cloudflare, di http://localhost:8788 (jalankan `npm run build` dulu) |
| `npm run lint` | Mengecek kode dengan ESLint |
| `npm run format` | Merapikan kode dengan Prettier |
| `npm run deploy` | Build lalu upload ke Cloudflare Pages (perlu `npx wrangler login` sekali) |

## Struktur folder

- `src/pages/`: halaman. Satu file = satu alamat, misalnya `template/index.astro` untuk `/template`.
- `src/layouts/Base.astro`: kerangka semua halaman (header, isi, footer).
- `src/components/`: komponen yang dipakai ulang: `Header`, `Footer`, `Button`, `ProductCard`, `Badge`, `Icon`, `Container`, `SedangDibuat`, dan `HeroBeranda` (hero bergerak di beranda).
- `src/components/cart/`: keranjang dan checkout. `keranjang.ts` (menyimpan isi keranjang di localStorage), `skema-checkout.ts` (aturan isian nama, email, centang refund dengan Zod; nanti dipakai juga di server), `Keranjang.astro` (isi `/keranjang`), `Checkout.astro` (isi `/checkout`).
- `src/data/products.json`: daftar template, harga, dan tanda `siapDijual` (cukup ubah di sini). `true` = ada tombol beli dan bisa masuk keranjang; `false` = tampil dengan label "Segera hadir" tanpa tombol beli.
- `src/data/produk.ts`: membaca dan memeriksa `products.json` saat build, plus fungsi bantu (format Rupiah, gambar pratinjau).
- `src/pages/pratinjau/`: membuat gambar pratinjau contoh saat build (diganti tangkapan layar asli di Milestone 13).
- `src/styles/global.css`: token warna, huruf, radius, dan bayangan (Tailwind `@theme`).
- `functions/`: kode server (Cloudflare Pages Functions). Contoh: `functions/api/health.ts` untuk `/api/health`.
- `db/`: skema dan migrasi D1 (diisi nanti).
- `public/`: file yang disajikan apa adanya (logo, favicon).
- `docs/`: catatan keputusan, design system, dan desain halaman.
- Kunci situs Turnstile: diisi lewat variabel `PUBLIC_TURNSTILE_SITE_KEY` saat build. Kalau kosong, dipakai kunci uji resmi Cloudflare (`1x00000000000000000000AA`, selalu lolos, bertuliskan "Hanya untuk pengujian"). Kunci situs memang publik; kunci rahasianya tidak boleh masuk repo.
- `wrangler.toml`: pengaturan Cloudflare Pages. Rahasia tidak boleh ditulis di sini; simpan di `.dev.vars` (lokal) dan secret Cloudflare.

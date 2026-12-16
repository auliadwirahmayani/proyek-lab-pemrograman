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

Astro 7 (output statis) + Tailwind CSS 4, Cloudflare Pages + Pages Functions (folder `functions/`), D1, Workers KV (penyimpanan file; R2 butuh kartu, lihat `docs/keputusan-teknis.md` poin 7), Resend, dan Sumopod Managed Payment. Alasan setiap pilihan ada di `docs/keputusan-teknis.md`.

Website contoh: https://semestar.pages.dev

Nama proyek diganti dari Studora ke Semestar (semester + star) di Milestone 4, karena alamat `studora.pages.dev` sudah dipakai orang lain dan ada beberapa aplikasi pelajar lain bernama Studora. Nama folder di repo kelompok awalnya tetap `app1-Studora`, lalu diganti menjadi `app1-Semestar` pada 16 Desember 2026 atas permintaan pemilik (README utama kelompok masih menyebut Studora karena bukan milik folder ini). Logo di `public/brand/` sudah memakai nama Semestar.

## Status

Milestone 15 selesai: produksi, Live Access, domain, dan SEO. Website produksi pindah ke domain sendiri **https://semestar.site** (KYC Live Sumopod mewajibkan custom domain); alamat lama `semestar.pages.dev` mengalihkan ke sana (`functions/_middleware.ts`). Ditambahkan peta situs `/sitemap.xml` (`src/pages/sitemap.xml.ts`), `public/robots.txt`, dan gambar pratinjau Open Graph 1200 × 630 (`public/og/`, dibuat dengan `npm run og:gambar`) untuk tampilan link di WhatsApp dan media sosial: satu gambar umum dan satu per template. **Pembayaran sungguhan aktif:** KYC Live Sumopod disetujui setelah memakai domain sendiri; situs online memakai Sumopod Live (`[env.production]` di `wrangler.toml`), laptop tetap sandbox. Satu pembelian nyata berhasil sampai file terunduh (`docs/testing.md` bagian 6). Langkah pindah ke Live ada di `docs/sumopod-notes.md` bagian "Pindah ke Live".

Sebelumnya, Milestone 14 selesai: keamanan dan pengujian. Hasil uji lengkap (lulus/gagal per skenario) ada di **`docs/testing.md`**. Yang ditambahkan: (1) audit rahasia `npm run cek:rahasia` (`skrip/keamanan/cek-rahasia.mjs`) yang memeriksa file sekarang dan seluruh riwayat git `app1-Studora`, termasuk mencari isi asli `.dev.vars` tanpa mencetaknya; (2) header keamanan di `public/_headers` (CSP tanpa skrip tempelan, larangan ditampilkan di situs lain, `Referrer-Policy: no-referrer` untuk `/unduh/` dan `/pesanan/`) dan `functions/api/_middleware.ts` untuk `/api/*`; (3) batas checkout 10 pesanan per 15 menit per IP; (4) kunci Turnstile ASLI untuk situs online (`src/data/turnstile.ts`; `npm run build` tetap memakai kunci uji untuk laptop, `npm run build:online`/`npm run deploy` memakai kunci asli dan gagal bila kuncinya kosong); (5) skrip uji `npm run uji:webhook` (`skrip/keamanan/uji-webhook.mjs`) yang mengirim webhook sukses, gagal, kedaluwarsa, ganda, dan palsu ke server LAPTOP dan memeriksa database lokal.

Sebelumnya, Milestone 13 selesai: produk nyata dan konten. Ketiga template (TaskFlow, GradeFlow, MoneyFlow, masing-masing Rp 15.000) sekarang file .xlsx asli dengan 4 lembar (Cara Pakai, data, dan ringkasan berumus) yang bisa dibuka di Excel dan Google Sheets. File asli **tidak ada di repo**: dibuat dan diuji di folder di luar repo, lalu diunggah ke Workers KV (lihat `skrip/penyimpanan/README.md`). Rumusnya diuji di Microsoft Excel dengan data contoh (170 pengecekan, semuanya cocok dengan hitungan manual). Halaman produk menampilkan foto setiap lembar (`public/pratinjau/*.webp`) dan daftar isi lembar. Halaman `/kebijakan` berisi Kebijakan Privasi, Syarat Pembelian, dan Kebijakan Refund (lapor file rusak paling lambat 7 hari). "Hubungi Kami" (email toko, `src/data/toko.ts`) ada di footer, halaman kebijakan, dan halaman pesanan gagal atau link habis.

Sebelumnya, Milestone 12 selesai: email, halaman status, dan cek pesanan. Begitu webhook Sumopod menandai pesanan `paid`, server mengirim email berisi link `/unduh/<token>` ke pembeli lewat **Brevo** (`functions/lib/email.ts`, `functions/lib/kirim-unduhan.ts`; alasan memilih Brevo di `docs/keputusan-teknis.md` poin 9). Email dikirim setelah balasan ke Sumopod, dan hasilnya dicatat di `orders` (`email_sent_at`, `email_attempts`, `email_error`; migrasi `0004`). Halaman `/pesanan/<nomor>` sekarang menampilkan status asli dari server (`GET /api/orders/status`): menunggu bayar (dengan tombol bayar dan pembaruan otomatis), lunas, gagal, atau kedaluwarsa. Link unduhan **tidak** ditampilkan di halaman, hanya dikirim ke email; halaman lunas menulis email tujuan yang disamarkan dan punya tombol **Kirim Ulang Email** (`POST /api/orders/resend-email`) yang membuat link pengganti (link lama tidak berlaku), maksimal 3 kali per jam per pesanan. Halaman `/cek-pesanan` mencari pesanan dengan email + nomor pesanan (`POST /api/orders/lookup`) dengan Turnstile dan batas 10 percobaan per 15 menit per IP; email atau nomor yang salah selalu dijawab dengan pesan yang sama. Untuk uji di laptop tanpa mengirim email sungguhan, tulis `EMAIL_PROVIDER=tiruan` di `.dev.vars`: isi email muncul di terminal wrangler.

Sebelumnya, Milestone 11: webhook pembayaran Sumopod di `POST /api/webhooks/sumopod` (`functions/api/webhooks/sumopod.ts`). Status `paid` sekarang hanya datang dari sini. Setiap surat webhook diperiksa keasliannya lewat header `X-Webhook-Token` (dibandingkan waktu-konstan dengan secret `SUMOPOD_WEBHOOK_TOKEN`), lalu `order_id`, `amount`, dan `payment_id`-nya dicocokkan dengan database. Kabar `payment.completed` menandai pesanan `paid` dan membuat satu token unduhan per template (aturan token di `functions/lib/token-unduhan.ts`). Kabar `payment.failed` dan `payment.expired` hanya mengubah pesanan yang masih `pending`. Surat yang sama dikirim berkali-kali tetap menghasilkan satu token. Setiap surat, termasuk yang ditolak, dicatat di tabel `payment_events` beserta hasilnya (kolom `result`, migrasi `0003`). Token unduhan sudah terbit, tetapi belum dikirim ke pembeli; pengiriman email di Milestone 12. Bentuk asli surat Sumopod dicatat di `docs/sumopod-notes.md`.

Sebelumnya, Milestone 10: pembayaran QRIS lewat Sumopod Managed Payment (**sandbox**, bukan uang sungguhan). Tombol "Bayar dengan QRIS" di `/checkout` membuat pesanan, lalu server membuat transaksi QRIS di Sumopod dengan `order_id` = nomor pesanan dan nominal dari database, menyimpan `payment_id` dan alamat halaman bayar, dan membawa pembeli ke halaman bayar Sumopod. Setelah bayar atau batal, Sumopod mengembalikan pembeli ke `/pesanan/[nomor]` (versi sederhana; status otomatis di Milestone 12). Kode pembayaran ada di balik antarmuka `functions/lib/payments/` (`provider.ts`, `sumopod.ts`, `mock.ts`, `pilih.ts`), jadi mengganti gateway cukup di folder itu. Status `paid` belum bisa terjadi di situs online sampai webhook dibuat (Milestone 11). Bentuk jawaban Sumopod yang asli dicatat di `docs/sumopod-notes.md`.

Sebelumnya, Milestone 9: penyimpanan file privat dan unduhan bertoken. File template disimpan di Workers KV `semestar-files` (tanpa alamat publik; dipakai KV karena R2 wajib kartu pembayaran) dan hanya bisa diambil lewat `GET /api/download?token=...`. Server memeriksa token (hanya hash SHA-256 yang disimpan di tabel `downloads`), status pesanan harus `paid`, masa berlaku 7 hari, dan batas 5 unduhan per template. Halaman `/unduh/[token]` menampilkan file beserta sisa jatah, atau pesan jelas bila tautan salah, kedaluwarsa, atau sudah dipakai 5 kali. Isi KV sekarang masih file CONTOH (template asli di Milestone 13). Di situs online belum ada pesanan yang bisa berstatus `paid` sampai webhook pembayaran dibuat (Milestone 11); untuk uji di laptop ada `npm run dev:tandai-lunas` yang hanya bisa memakai database lokal.

Sebelumnya, Milestone 8: database Cloudflare D1 (`semestar-db`) dan pembuatan pesanan di server. Tombol "Bayar dengan QRIS" di `/checkout` mengirim isian ke `POST /api/orders`; server memeriksa ulang isian dengan skema Zod yang sama, memeriksa token Turnstile, menghitung harga dari tabel `products` (bukan dari browser), lalu mencatat pesanan berstatus `pending` dengan nomor acak seperti `SMT-7K3Q9XWD2MPAR8TB4FHN`. Halaman menampilkan nomor pesanan dan total dari server; pembayaran QRIS belum dibuka (Milestone 10). Sebelumnya (Milestone 7): keranjang dan form checkout tanpa akun. Template bisa dimasukkan ke keranjang dari halaman detail ("Beli Sekarang" atau "Masukkan Keranjang"); isi keranjang disimpan di browser (localStorage) sehingga tetap ada setelah refresh, dan jumlahnya tampil di tombol Keranjang di header. Halaman `/checkout` berisi form nama dan email yang diperiksa dengan Zod, centang Kebijakan Refund, dan Cloudflare Turnstile (masih kunci uji). Sebelumnya (Milestone 6): beranda dengan hero bergerak, katalog `/template`, dan halaman detail setiap template dengan galeri pratinjau (gambar contoh; tangkapan layar asli di Milestone 13). Halaman yang fiturnya belum dibuat (cek pesanan, isi kebijakan) menampilkan penjelasan "sedang dibuat", jadi tidak ada tautan ke halaman kosong. Website online di https://semestar.pages.dev. Deploy dilakukan manual dari laptop (lihat alasannya di `docs/keputusan-teknis.md`).

### Urutan aman setiap ada perubahan

1. `git pull`, lalu kerjakan perubahan.
2. `npm run build` dan `npm run lint` harus lolos.
3. Commit dan push (hanya isi `app1-Semestar`).
4. `npm run deploy` dari folder `app1-Semestar`.

Deploy selalu setelah push, karena yang di-upload adalah isi laptop: perubahan yang belum selesai ikut tayang kalau deploy dilakukan lebih dulu.

## Cara menjalankan

Butuh Node.js 22.23 atau lebih baru (versi yang dipakai tercatat di `.node-version`). Semua perintah dijalankan dari folder `app1-Semestar`.

| Perintah | Fungsi |
|---|---|
| `npm install` | Memasang semua paket (sekali saja, atau setelah `package.json` berubah) |
| `npm run dev` | Menjalankan website di http://localhost:4321 (tanpa folder `functions/`) |
| `npm run build` | Membuat versi siap online di folder `dist/` |
| `npm run pages:dev` | Menjalankan hasil build beserta `functions/` seperti di Cloudflare, di http://localhost:8788 (jalankan `npm run build` dulu) |
| `npm run lint` | Mengecek kode dengan ESLint |
| `npm run format` | Merapikan kode dengan Prettier |
| `npm run deploy` | Build lalu upload ke Cloudflare Pages (perlu `npx wrangler login` sekali) |
| `npm run db:migrate:local` / `db:seed:local` | Menyiapkan database D1 di laptop dan mengisi harga dari `products.json` (lihat `skrip/db/README.md`) |
| `npm run db:migrate:remote` / `db:seed:remote` | Sama, untuk database online |
| `npm run file:contoh` | Membuat file .xlsx CONTOH di `.wrangler/file-produk/` (tidak masuk git) bagi yang tidak punya file asli. Tidak menimpa file yang sudah ada, kecuali `-- --timpa` |
| `npm run file:upload:local` / `file:upload:remote` | Mengunggah file dari `.wrangler/file-produk/` ke Workers KV di laptop / online |
| `npm run dev:tandai-lunas -- <SMT-...\|terbaru>` | KHUSUS LAPTOP: menandai pesanan uji `paid` dan mencetak tautan unduhannya. Menolak database online |
| `npm run build:online` | Build untuk situs online (kunci Turnstile asli). Dipakai otomatis oleh `npm run deploy` |
| `npm run cek:rahasia` | Audit rahasia: mencari API key/token di file sekarang dan seluruh riwayat git folder ini, termasuk saat masih bernama `app1-Studora` (Milestone 14) |
| `npm run uji:webhook` | KHUSUS LAPTOP: uji alur pembayaran dan keamanan terhadap server `wrangler pages dev --port 8790 --binding EMAIL_PROVIDER=tiruan` (lihat `docs/testing.md`) |
| `npm run og:gambar` | Membuat ulang gambar pratinjau Open Graph di `public/og/` (Milestone 15). Jalankan setelah nama, ringkasan, harga, atau foto produk berubah |
| `npm run bayar:coba-sandbox` | Membuat SATU transaksi uji (`UJI-M10-...`, Rp 15.000) di Sumopod sandbox dan mencetak jawabannya, untuk melihat bentuk jawaban asli. Butuh `SUMOPOD_API_KEY` di `.dev.vars` |

## Struktur folder

Lapisan teratas folder `app1-Semestar` (dirapikan 16 Desember 2026):

```
app1-Semestar/
├── docs/       catatan, keputusan teknis, hasil uji, desain, catatan.md
├── functions/  kode server (Cloudflare Pages Functions)
├── public/     file statis: logo, gambar pratinjau, _headers, robots.txt
├── skrip/      skrip bantu: db/, keamanan/, pembayaran/, penyimpanan/, seo/
├── src/        halaman dan komponen website (Astro)
├── README.md, AI-Log.md
└── file pengaturan (package.json, astro.config.mjs, wrangler.toml, tsconfig.json,
    eslint.config.js, .prettierrc.json, dll.): wajib di sini, karena Astro,
    Cloudflare, ESLint, dan Prettier mencarinya di lapisan teratas
```

- `src/pages/`: halaman. Satu file = satu alamat, misalnya `template/index.astro` untuk `/template`.
- `src/layouts/Base.astro`: kerangka semua halaman (header, isi, footer).
- `src/components/`: komponen yang dipakai ulang: `Header`, `Footer`, `Button`, `ProductCard`, `Badge`, `Icon`, `Container`, `SedangDibuat`, dan `HeroBeranda` (hero bergerak di beranda).
- `src/components/cart/`: keranjang dan checkout. `keranjang.ts` (menyimpan isi keranjang di localStorage), `skema-checkout.ts` (aturan isian nama, email, centang refund dengan Zod; nanti dipakai juga di server), `Keranjang.astro` (isi `/keranjang`), `Checkout.astro` (isi `/checkout`).
- `src/data/products.json`: daftar template, harga, dan tanda `siapDijual` (cukup ubah di sini). `true` = ada tombol beli dan bisa masuk keranjang; `false` = tampil dengan label "Segera hadir" tanpa tombol beli.
- `src/data/produk.ts`: membaca dan memeriksa `products.json` saat build, plus fungsi bantu (format Rupiah, gambar pratinjau). Setiap template punya daftar `lembar` dan nomor lembar `sampul`.
- `src/data/toko.ts`: email toko dan batas hari lapor refund, dipakai website dan `functions/`.
- `public/pratinjau/`: foto setiap lembar template dari Excel (`<slug>-<n>.webp`).
- `src/styles/global.css`: token warna, huruf, radius, dan bayangan (Tailwind `@theme`).
- `functions/`: kode server (Cloudflare Pages Functions). `functions/api/health.ts` untuk `/api/health`; `functions/api/orders.ts` untuk `POST /api/orders` (membuat pesanan); `functions/api/download.ts` untuk `GET /api/download` (mengirim file dengan token); `functions/api/webhooks/sumopod.ts` untuk `POST /api/webhooks/sumopod` (kabar pembayaran dari Sumopod, Milestone 11). `functions/lib/token-unduhan.ts` berisi aturan token unduhan yang dipakai bersama.
- `functions/lib/payments/`: modul pembayaran (Milestone 10). `provider.ts` berisi antarmuka `createPayment()` dan `verifyWebhook()`; `sumopod.ts` untuk Sumopod; `mock.ts` penyedia tiruan khusus laptop; `pilih.ts` memilih penyedia dari `PAYMENT_PROVIDER` (kosong = Sumopod).
- `skrip/pembayaran/coba-sandbox.mjs`: skrip percobaan satu transaksi sandbox (`npm run bayar:coba-sandbox`).
- `skrip/penyimpanan/`: skrip pembuat file contoh dan pengunggah file template ke Workers KV. Cara mengganti template asli ada di `skrip/penyimpanan/README.md`.
- `public/_redirects`: semua alamat `/unduh/<token>` memakai halaman `src/pages/unduh/index.astro`, dan semua `/pesanan/<nomor>` memakai `src/pages/pesanan/index.astro`.
- `skrip/db/`: migrasi database D1 (`skrip/db/migrations/`) skrip pengisi harga (`skrip/db/seed-produk.mjs`), dan skrip uji khusus laptop `skrip/db/tandai-lunas-dev.mjs`. Penjelasan tabel di `skrip/db/README.md`.
- `public/`: file yang disajikan apa adanya (logo, favicon, `robots.txt`, gambar Open Graph `og/`).
- `skrip/seo/buat-gambar-og.mjs`: pembuat gambar Open Graph (`npm run og:gambar`, butuh Chrome atau Edge).
- `docs/`: catatan keputusan, design system, dan desain halaman.
- Kunci situs Turnstile (Milestone 14): `src/data/turnstile.ts`. `npm run build` memakai kunci uji resmi Cloudflare (`1x00000000000000000000AA`, selalu lolos, untuk laptop); `npm run build:online` (dipakai `npm run deploy`) memakai kunci asli widget Semestar yang hanya berlaku di `semestar.pages.dev`. `PUBLIC_TURNSTILE_SITE_KEY` saat build mengalahkan keduanya. Kunci situs memang publik; kunci rahasianya tidak boleh masuk repo.
- `public/_headers` dan `functions/api/_middleware.ts`: header keamanan (Milestone 14). Semua skrip dan CSS dibuat sebagai file di `/_astro/` (`astro.config.mjs`), jadi CSP tidak mengizinkan skrip tempelan. Kalau menambah layanan luar (skrip, gambar, font dari situs lain), tambahkan alamatnya di CSP.
- `skrip/keamanan/`: skrip audit rahasia dan uji alur pembayaran (Milestone 14).
- `wrangler.toml`: pengaturan Cloudflare Pages dan sambungan database D1 (`env.DB`), dan penyimpanan file Workers KV (`env.FILES`). Rahasia tidak boleh ditulis di sini; simpan di `.dev.vars` (lokal) dan secret Cloudflare.
- Kunci rahasia Turnstile: `TURNSTILE_SECRET_KEY`. Di laptop ditulis di `.dev.vars` (tidak masuk git); isinya kunci rahasia uji resmi Cloudflare `1x0000000000000000000000000000000AA` (pasangan kunci situs uji). Online berisi kunci rahasia ASLI widget Semestar (sejak Milestone 14), dipasang dengan `npx wrangler pages secret put TURNSTILE_SECRET_KEY`. Tanpa kunci ini server menolak semua pesanan.
- Pembayaran (Milestone 10): API key Sumopod **sandbox** `SUMOPOD_API_KEY` ditulis pemilik sendiri di `.dev.vars` (lokal) dan dipasang online dengan `npx wrangler pages secret put SUMOPOD_API_KEY` (diketik/ditempel di terminal, bukan di chat). Tanpa kunci ini checkout membalas "Pembayaran sedang tidak bisa dipakai". Nilai yang bukan rahasia ada di `[vars]` `wrangler.toml`: `SUMOPOD_API_BASE` (alamat sandbox; diganti ke Live di Milestone 15) dan `ALAMAT_SITUS` (Sumopod hanya menerima alamat kembali https, jadi uji dari laptop dikembalikan ke situs online).
- Webhook (Milestone 11): token webhook Sumopod `SUMOPOD_WEBHOOK_TOKEN` (`whtok_...`, dari dashboard Sumopod project Semestar → Managed Payment → Settings → Webhook → Reveal) ditulis pemilik sendiri di `.dev.vars` dan dipasang online dengan `npx wrangler pages secret put SUMOPOD_WEBHOOK_TOKEN`, lalu `npm run deploy` (secret baru dipakai setelah deploy). Alamat webhook di dashboard yang sama: `https://semestar.pages.dev/api/webhooks/sumopod`. Tanpa token ini semua webhook ditolak (401) dan pesanan tidak pernah lunas. Untuk uji dari laptop, Sumopod tidak bisa mengirim ke localhost; pakai terowongan sementara `cloudflared tunnel --url http://127.0.0.1:8790` dan isi alamat `https://<acak>.trycloudflare.com/api/webhooks/sumopod` di dashboard, lalu kembalikan ke alamat online setelah selesai.
- Penyedia tiruan untuk uji di laptop: tulis `PAYMENT_PROVIDER=tiruan` (atau `tiruan-gagal` untuk menguji pesan galat, atau `sumopod` untuk sandbox sungguhan) di `.dev.vars`, lalu jalankan ulang `wrangler pages dev`. `PAYMENT_PROVIDER` sengaja tidak ditulis di `wrangler.toml`, karena nilai di sana menimpa `.dev.vars`. Tiruan ditolak bila alamat situs bukan localhost/127.0.0.1.

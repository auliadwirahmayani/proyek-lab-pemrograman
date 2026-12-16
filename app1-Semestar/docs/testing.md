# Hasil uji keamanan dan alur pembelian (Milestone 14)

Tanggal uji: 15 Desember 2026. Semua hasil di bawah adalah hasil uji sungguhan
yang dijalankan, bukan rencana. Kolom **Hasil**: LULUS atau GAGAL. Skenario
yang belum bisa diuji ditandai BELUM, dengan alasannya.

Ibaratnya pemeriksaan toko sebelum dibuka untuk pembeli sungguhan: cek tidak
ada kunci yang tertinggal (audit rahasia), cek gembok dan satpam (header dan
batas percobaan), lalu latihan menjadi pembeli dan "kurir" Sumopod dari awal
sampai akhir (uji alur).

## Cara mengulang uji

Semua perintah dari folder `app1-Semestar` (dulu `app1-Studora`).

| Uji | Perintah |
|---|---|
| Audit rahasia | `npm run cek:rahasia` |
| Alur pembayaran (penyedia tiruan) | Terminal 1: `npm run build` lalu `npx wrangler pages dev --port 8790 --binding EMAIL_PROVIDER=tiruan`. Terminal 2: `npm run uji:webhook` |
| Alur pembayaran (token webhook Sumopod asli) | Terminal 1: `npx wrangler pages dev --port 8790 --binding EMAIL_PROVIDER=tiruan --binding PAYMENT_PROVIDER=sumopod`. Terminal 2: `npm run uji:webhook -- --token dev-vars` (membuat 2 transaksi Sumopod **sandbox**) |

`--binding EMAIL_PROVIDER=tiruan` penting: tanpa itu `.dev.vars` lokal
memakai Brevo dan email uji benar-benar terkirim. Skrip uji hanya mau
berjalan terhadap localhost/127.0.0.1 dan hanya mengubah database lokal.

## 1. Audit rahasia

Alat: `skrip/keamanan/cek-rahasia.mjs` (dibuat sendiri, tanpa mengunduh alat luar).
Memeriksa file sekarang dan **seluruh riwayat git** folder `app1-Studora`
(semua commit, semua branch), karena repo ini publik dan rahasia yang pernah
ter-commit tetap bisa dibaca walaupun file-nya sudah dihapus.

| Pemeriksaan | Hasil |
|---|---|
| Pola kunci: Brevo (`xkeysib-`, `xsmtpsib-`), token webhook Sumopod (`whtok_`), secret Svix (`whsec_`), kunci rahasia Turnstile, kunci privat, token Cloudflare, rahasia yang ditulis langsung di kode | LULUS: tidak ada. Satu-satunya `whtok_` adalah token tiruan `whtok_tiruan_semestar_lokal` (sengaja publik, hanya diterima di localhost) |
| Isi asli `.dev.vars` (SUMOPOD_API_KEY, SUMOPOD_WEBHOOK_TOKEN, BREVO_API_KEY) dicari apa adanya di file dan riwayat; nilainya tidak pernah dicetak | LULUS: tidak ditemukan di mana pun |
| File terlarang pernah di-commit (`.dev.vars`, `.env`, `.xlsx/.xls/.ods`, `.pem/.key`) | LULUS: tidak pernah |
| Email pribadi | LULUS: selain email toko `semestar26@gmail.com`, yang muncul hanya alamat contoh di teks/kode (`nama@gmail.com`, `uji@gmail.com`, `a@gmail.com`, `nadia@gmail.com`, `mayra@gmail.com` di komentar contoh samaran) dan `onboarding@resend.dev`. Gmail pribadi pemilik tidak ada |
| Token PALSU di skrip uji `skrip/keamanan/uji-webhook.mjs` (`whtok_palsu_dari_penyerang_123`, untuk uji webhook palsu) | Audit kedua menandainya (3 temuan). Diperiksa: bukan rahasia; dimasukkan ke daftar izin di `cek-rahasia.mjs`. Audit ulang LULUS |
| Skrip benar-benar bisa menemukan rahasia (uji skrip itu sendiri): file sementara berisi kunci Brevo dan token webhook PALSU | LULUS: keduanya ditemukan, skrip keluar dengan kode 1; file sementara dihapus |

Cakupan: 89 file teks sekarang, 32 commit yang menyentuh `app1-Studora`
(16.839 baris tambahan). Folder anggota lain tidak diperiksa (bukan milik
proyek ini).

## 2. Header keamanan dan batas percobaan

| Skenario | Cara | Hasil |
|---|---|---|
| CSP di semua halaman tanpa `unsafe-inline`, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff` | S12a, `curl -I` | LULUS |
| Tidak ada skrip/gaya tempelan di HTML hasil build | `grep` di `dist/` | LULUS: 0 `<script>` tanpa `src`, 0 `<style>` |
| Halaman tetap jalan di bawah CSP: beranda (hero bergerak), detail produk, checkout (widget Turnstile), halaman pesanan (berubah otomatis ke "Pembayaran berhasil"), `/unduh/<token>`, `/cek-pesanan` | Browser, konsol devtools | LULUS: tidak ada pelanggaran CSP di konsol |
| `/unduh/<token>` dan `/pesanan/<nomor>`: `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex` | S12b | **GAGAL lalu diperbaiki**: Cloudflare menggabungkan nilai umum dan khusus menjadi `strict-origin-when-cross-origin, no-referrer`. Diperbaiki dengan `! Referrer-Policy` di `public/_headers`; uji ulang LULUS |
| `/api/*`: `nosniff`, `Cache-Control: no-store`, CSP `default-src 'none'` | S12c | LULUS |
| Checkout ke-11 dalam 15 menit dari IP yang sama ditolak (429) | S10, dan di browser | LULUS: pesan "Terlalu banyak pesanan dalam waktu singkat…" tampil di bawah tombol Bayar |
| Cek pesanan ke-11 dalam 15 menit ditolak (429) | S11 | LULUS |
| Build online tanpa kunci Turnstile asli | `npm run build:online` sebelum kunci diisi | LULUS: build berhenti dengan galat "KUNCI_SITUS_ASLI Turnstile belum diisi" |

## 3. Alur pembayaran di laptop

Server: `wrangler pages dev` port 8790, database D1 lokal, email tiruan.
Kolom "tiruan" = penyedia tiruan; "asli" = penyedia Sumopod sandbox dengan
token webhook asli dari `.dev.vars`.

| No | Skenario | Yang diharapkan | Tiruan | Asli |
|---|---|---|---|---|
| S1 | Sukses: kabar `payment.completed` asli | 200, status `paid`, 1 token per template | LULUS | LULUS |
| S2a | Klik ganda/kiriman ulang: kabar lunas yang sama dikirim lagi | 200 `sudah-lunas`, tidak ada token kedua (email hanya dikirim untuk token baru) | LULUS | LULUS |
| S2b | 5 kabar lunas datang **bersamaan** | Tepat satu `lunas-token-1`, sisanya `sudah-lunas`, 1 token | LULUS | (tidak dijalankan) |
| S3a | Gagal: `payment.failed` | Status `failed`, tanpa token | LULUS | (tidak dijalankan) |
| S3b | Lunas datang setelah gagal (uang ternyata masuk) | Status `paid`, token terbit | LULUS | (tidak dijalankan) |
| S4 | Kedaluwarsa: `payment.expired` | Status `expired`, tanpa token | LULUS | (tidak dijalankan) |
| S5 | Gagal/kedaluwarsa datang setelah lunas | Diabaikan, status tetap `paid` | LULUS | LULUS |
| S6a | Webhook palsu tanpa token | 401, tidak ada yang berubah | LULUS | LULUS |
| S6b | Webhook palsu dengan token salah | 401 | LULUS | LULUS |
| S6c | Token tiruan dikirim saat penyedia Sumopod | 401 | — | LULUS |
| S6d | Token benar, nominal diubah jadi Rp 1.000 | 409 | LULUS | LULUS |
| S6e | Token benar, `payment_id` lain | 409 | LULUS | LULUS |
| S6f | Setelah S6a–e pesanan tetap `pending` tanpa token unduhan | — | LULUS | LULUS |
| S6g | Kabar untuk nomor pesanan yang bukan milik toko | 200 diabaikan | LULUS | LULUS |
| S6h | Isi bukan JSON | 400 | LULUS | LULUS |
| S6i | Isi lebih dari 64 KB | 413 | LULUS | LULUS |
| S7 | Klik ganda tombol Bayar (2 checkout bersamaan) | Keduanya 201 dengan nomor berbeda | LULUS (lihat catatan 2) | (tidak dijalankan) |
| S8 | Harga diubah dari browser (`total: 1`, `harga: 1`) | Diabaikan, total dari database Rp 30.000 | LULUS | (tidak dijalankan) |
| S9a | Unduh dengan batas 2: unduh, unduh, unduh | 200, 200, 403 | LULUS | LULUS |
| S9b | 5 unduhan bersamaan saat sisa jatah 1 | Tepat satu 200 | LULUS | LULUS |
| S9c | Token unduhan kedaluwarsa | 410 | LULUS | LULUS |
| S9d | Token tebakan | 404 | LULUS | LULUS |
| S10 | Batas checkout | 429 pada pesanan ke-11 | LULUS | (tidak dijalankan) |
| S11 | Batas cek pesanan | 429 pada percobaan ke-11 | LULUS | LULUS |
| S12a–c | Header keamanan | lihat bagian 2 | LULUS | LULUS |

Ringkasan: tiruan **26 lulus, 0 gagal** (setelah perbaikan header; sebelum
perbaikan 25 lulus, 1 gagal), asli **20 lulus, 0 gagal**. Dengan token asli
sebagian skenario sengaja tidak dijalankan karena setiap checkout membuat
transaksi Sumopod sandbox sungguhan; pemeriksaan yang berbeda antara tiruan dan
asli hanya pemeriksaan token, dan itu sudah diuji (S6a–c).

Uji di browser (penyedia tiruan): TaskFlow → Beli Sekarang → checkout → widget
Turnstile tampil → Bayar → halaman `/pesanan/<nomor>` "Menunggu pembayaran" →
kabar lunas dikirim → halaman berubah sendiri menjadi "Pembayaran berhasil" →
link di email tiruan (log server) membuka `/unduh/<token>` dengan tombol
"Unduh TaskFlow" (5 dari 5 unduhan). LULUS.

Catatan:

1. Surat `payment.failed` dan `payment.expired` ASLI dari Sumopod belum pernah
   terlihat (pemilik memilih tidak menunggu 24 jam). S3 dan S4 memakai bentuk
   surat yang sama dengan surat lunas asli (`event_type` + `data`). Kode
   webhook juga membaca `event`, `type`, atau `data.status` sebagai cadangan.
2. Klik ganda tombol Bayar: server membuat dua pesanan pending terpisah bila
   dua permintaan benar-benar datang bersamaan. Di browser tombol dikunci
   selama permintaan berjalan (`sedangKirim`), jadi pembeli biasa hanya membuat
   satu. Pesanan yang tidak dibayar kedaluwarsa sendiri, dan pembeli hanya
   ditagih untuk halaman bayar yang dibukanya. Dianggap aman.
3. Batas percobaan tidak atomik (dua permintaan yang tepat bersamaan bisa
   sama-sama lolos); cukup untuk mencegah ribuan percobaan.
4. Turnstile belum memeriksa `hostname` di jawaban Cloudflare. Token Turnstile
   hanya bisa dibuat dengan kunci situs Semestar yang terikat ke hostname
   terdaftar, jadi risikonya kecil.

## 4. Uji online (https://semestar.pages.dev)

Setelah commit 2b06bd2 dan deploy https://51fad1af.semestar.pages.dev
(pemilik lebih dulu memasang secret `TURNSTILE_SECRET_KEY` asli).

| Skenario | Hasil |
|---|---|
| Beranda, `/pesanan/<nomor>`, `/unduh/<token>`, gambar pratinjau 200; halaman lain 308 ke alamat bergaris miring lalu 200 | LULUS |
| Header halaman: CSP, `X-Frame-Options: DENY`, `nosniff`, HSTS, `Permissions-Policy`, `Cross-Origin-Opener-Policy` | LULUS |
| `/unduh/<token>`: `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex` | LULUS |
| `/api/health`: `nosniff`, `Cache-Control: no-store`, `noindex`. Ternyata Cloudflare juga menempelkan CSP dari `_headers` ke balasan Functions, jadi CSP `default-src 'none'` dari `_middleware.ts` tidak dipakai (middleware tidak menimpa header yang sudah ada). Tidak berbahaya | LULUS |
| Halaman `/checkout` dan `/cek-pesanan` memakai kunci situs ASLI (`0x4AAAAAAGwmFQjeqAoDmnLZ`), tidak ada kunci uji | LULUS |
| Widget Turnstile asli tampil ("Verifikasi bahwa Anda adalah manusia") tanpa galat CSP di konsol | LULUS |
| `POST /api/orders` dengan token Turnstile palsu (yang dulu lolos dengan kunci uji) | LULUS: 403 "Pemeriksaan keamanan gagal" |
| `POST /api/orders/lookup` dengan token Turnstile palsu | LULUS: 403 |
| Webhook online tanpa token | LULUS: 401 |
| Webhook online dengan token tiruan `whtok_tiruan_semestar_lokal` | LULUS: 401 (tiruan hanya untuk laptop) |
| Unduh dengan token tebakan | LULUS: 404 |
| Checkout sungguhan sampai halaman bayar sandbox | Lihat bagian 5 (dilakukan pemilik, karena centang Turnstile harus dikerjakan manusia) |

## 5. Uji di HP sungguhan

Dilakukan pemilik setelah deploy, di HP Samsung dengan browser Samsung
Internet, ke https://semestar.pages.dev (Sumopod masih sandbox; halaman bayar
bertuliskan "Test Mode", pembayaran disimulasikan lewat tombol di halaman itu).

| Langkah | Hasil |
|---|---|
| 1. Beranda tampil rapi, hero bergerak | LULUS |
| 2. Detail template, galeri pratinjau digeser | LULUS |
| 3. Beli Sekarang → isi nama dan email → centang refund → centang Turnstile ASLI | LULUS |
| 4. Bayar dengan QRIS → halaman bayar Sumopod sandbox "Semestar, IDR 15.000" terbuka | LULUS (tangkapan layar pemilik) |
| 5. Simulasi bayar → kembali ke Semestar → "Pembayaran berhasil" | LULUS |
| 6. Email dari Semestar → link unduhan → file .xlsx terunduh | LULUS |
| 7. Cek Pesanan dengan email + nomor | LULUS |

Laporan pemilik: "semua lancar, Samsung Internet". Dicocokkan dengan database
online: pesanan SMT-10F8GVCSA46SXXHHX23F (TaskFlow, Rp 15.000) dibuat
09.28.25 UTC, berstatus `paid` 09.30.13 lewat webhook asli Sumopod (hasil
`lunas-token-1`), email terkirim 09.30.14 tanpa galat, 1 unduhan tercatat.

## Kesimpulan

Kriteria Milestone 14 terpenuhi: tidak ada rahasia di repo (bagian 1), dan
semua skenario uji tercatat dengan hasilnya (bagian 2–5). Satu uji sempat
GAGAL (Referrer-Policy tergabung) dan sudah diperbaiki. Sisa yang belum bisa
diuji: surat gagal/kedaluwarsa ASLI dari Sumopod (catatan 1 di bagian 3) dan
alur dengan kunci Live (Milestone 15).

## 6. Milestone 15: SEO dan persiapan produksi (15 Desember 2026)

Di laptop (`npm run build`, `wrangler pages dev --port 8790 --binding EMAIL_PROVIDER=tiruan`):

| Uji | Hasil |
|---|---|
| `/robots.txt` | LULUS: 200 `text/plain`, melarang `/api/`, `/unduh/`, `/pesanan/`, `/checkout/`, `/keranjang/`, `/cek-pesanan`, menunjuk ke sitemap |
| `/sitemap.xml` | LULUS: 200 `application/xml`, 6 alamat (beranda, katalog, 3 template, kebijakan), semuanya `https://semestar.pages.dev/...` |
| `/og/semestar.png`, `/og/<slug>.png` | LULUS: 200 `image/png`, 1200 × 630, 76–135 KB, diperiksa dengan mata |
| Meta Open Graph | LULUS: semua halaman punya `og:image` lengkap (https), ukuran, dan `og:image:alt`; halaman template memakai gambar produknya; `twitter:card` = `summary_large_image` |
| Regresi `npm run uji:webhook` (penyedia tiruan) | LULUS: 26 lulus, 0 gagal |
| `npm run cek:rahasia` | LULUS: tidak ada rahasia |

Belum diuji (menunggu Live Access Sumopod, belum diajukan): kunci Live dan
satu pembelian nyata sampai file terunduh. Langkahnya di
`docs/sumopod-notes.md` bagian "Pindah ke Live".

### Domain semestar.site (16 Desember 2026, laptop)

Server laptop yang sama, dengan header `Host` diganti untuk meniru alamat online:

| Uji | Hasil |
|---|---|
| `Host: semestar.pages.dev`, `GET /template/taskflow/?a=1` | LULUS: 301 ke `https://semestar.site/template/taskflow/?a=1` |
| `Host: www.semestar.site`, jalur sama | LULUS: 301 ke `https://semestar.site/template/taskflow/?a=1` |
| `Host: semestar.site` dan `Host: abc123.semestar.pages.dev` (pratinjau) | LULUS: 200, tidak dialihkan |
| `Host: semestar.pages.dev`, `GET /api/health` dan `POST /api/webhooks/sumopod` | LULUS: tidak dialihkan (200; webhook dijawab server, 503 karena penyedia tiruan menolak hostname bukan laptop, sesuai aturan gagal-tertutup) |
| Sitemap, canonical, og:image | LULUS: semuanya `https://semestar.site/...`; gambar Open Graph dibuat ulang bertuliskan semestar.site |
| `npm run uji:webhook` | LULUS: 26 lulus, 0 gagal |

### Transaksi nyata mode Live (16 Desember 2026, online)

Pembelian sungguhan oleh pemilik di https://semestar.site setelah deploy mode Live (commit 910f2dc).

| Uji | Hasil |
|---|---|
| Pesanan SMT-FR1XPQDD3Y5KFZFEA0D3 (GradeFlow, Rp 15.000), bayar QRIS sungguhan | LULUS: Sumopod Live mencatat completed (fee 405, net 14.595) |
| Webhook pertama (17.40 WIB, 2 kiriman + 1 sebelum deploy ulang) | GAGAL: 401 `ditolak-token`. Secret SUMOPOD_WEBHOOK_TOKEN yang terpasang bukan token webhook Live (panjang 38 huruf; token whtok_ asli 70 huruf). Pesanan tertahan pending |
| Perbaikan: pemilik memasang ulang token Live, deploy ulang (004510fb), Resend sekali dari tab Webhooks | LULUS: `lunas-token-1`, status paid 10.50.54 UTC |
| Email link unduhan | LULUS: terkirim 10.50.54 UTC tanpa galat |
| Unduh file | LULUS: 1 unduhan 10.53.29 UTC; pemilik: "file bisa dibuka" |

Pelajaran: setelah memasang token webhook baru, langsung cek pesanan pertama; tab Webhooks Sumopod menampilkan balasan 401 "Token webhook tidak valid" bila token salah.

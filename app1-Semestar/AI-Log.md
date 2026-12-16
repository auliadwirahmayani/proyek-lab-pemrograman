# AI Log — Semestar

Versi ringkas. Catatan lengkap per milestone (semua prompt, bukti uji, dan kendala) ada di [docs/AI-Log-lengkap.md](docs/AI-Log-lengkap.md). Entri lama tetap menulis nama lama (Studora, app1-Studora) karena itu catatan sejarah.

**Alat yang dipakai:**

| Tools | Model | Alat/skill | Penggunaan |
|---|---|---|---|
| Claude Code (aplikasi desktop) | Sonnet 5.5 | Git, pencarian web | Milestone 0 sampai 1: memeriksa repo, riset batas paket gratis, menyusun dokumen. Juga perapian README dan AI-Log |
| Claude Code (aplikasi desktop) | Opus 5.5 | npm, Astro, Tailwind, ESLint, Prettier, Zod | Milestone 4 sampai 15: menulis kode website dan server |
| Claude Code + MCP Pen.dev (Pencil) | Opus 5.5 | Pen.dev, pratinjau web (HTML + WebGL) | Milestone 2, 3, dan logo Milestone 4: design system, logo, maskot, wireframe, desain halaman |
| Claude Code (aplikasi desktop) | Opus 5.5 | Wrangler (Pages, D1, KV), cloudflared | Deploy, database, penyimpanan file, dan uji webhook dari laptop |
| Claude Code (aplikasi desktop) | Opus 5.5 | Browser, curl, Lighthouse, skrip uji sendiri | Menguji tampilan, endpoint, dan skor performa |
| Claude Code (aplikasi desktop) | Opus 5.5 | Python (openpyxl), PowerShell + Microsoft Excel, Chrome/Edge headless | Milestone 13 dan 15: membuat dan menguji template .xlsx, membuat gambar Open Graph |
| Claude Code (aplikasi desktop) | Opus 5.5 | Aturan Anti-Slop (dibaca dari GitHub, diterapkan manual) | Milestone 2: audit desain (plugin-nya belum terpasang) |

**Cara kerja:** pemilik proyek memutuskan arah dan menyetujui setiap commit, push, dan deploy. Kunci rahasia (API key, token, secret Cloudflare) selalu dipasang sendiri oleh pemilik di terminal; AI tidak pernah melihat nilainya. Setiap milestone diuji dengan `npm run build`, `npm run lint`, `tsc` untuk `functions/`, dan `prettier --check`.

## Milestone 0 — Persiapan repository bersama (13 Desember 2026)
- Alat dan model: Claude Code, Sonnet 5.5. Alat: Git.
- Tujuan: memeriksa repo hasil clone, lalu membuat README, .gitignore, dan AI Log pertama.
- Hasil: repo terhubung ke origin, branch main, identitas commit mayranabilakin. Memakai AI-Log.md yang sudah ada, bukan LOG-AI.md, supaya tidak ada dua log.
- Kendala: izin push baru terbukti saat push pertama (dry-run tidak cukup).
- Diperiksa manual: ya (remote, branch, dan identitas commit dicek lewat git).

## Milestone 1 — Riset, keputusan teknis, dan akses Sumopod (14 Desember 2026)
- Alat dan model: Claude Code, Sonnet 5.5. Alat: pencarian web.
- Tujuan: membaca screenshot dashboard Sumopod, meriset batas paket gratis (Cloudflare, Resend), dan menyusun docs/keputusan-teknis.md, fitur.md, sumopod-notes.md.
- Hasil: akses Managed Payment terbukti, KYC Live terbuka untuk Individual, ditemukan metode QRIS Instant (koreksi roadmap). Peluncuran awal hanya TaskFlow.
- Revisi harga: Rp 25.000 dinilai pemilik terlalu mahal, jadi diubah ke **Rp 15.000** (biaya QRIS Rp 405, terima Rp 14.595). Harga adalah keputusan pemilik, bukan data pasar.
- Kendala: dokumentasi Sumopod tidak memuat skema respons dan batas nominal (dicatat "belum jelas"). Screenshot tidak di-commit karena menampilkan 4 karakter terakhir API key.
- Diperiksa manual: sebagian (angka batas gratis belum dicek langsung oleh manusia).

## Milestone 2 — Branding dan design system (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: MCP Pen.dev, pratinjau web, skrip rumus kontras WCAG, aturan Anti-Slop (manual).
- Tujuan: membuat 5 arah desain biru-kuning dengan maskot bintang, logo, shader, dan design token di STUDORA.pen.
- Hasil: arah **Pop Blok** (kobalt #1E3FC7, kuning #FFCD1C, garis dan bayangan keras hitam), font Bricolage Grotesque + DM Sans, maskot bintang berkacamata, 6 logo SVG (teks diubah jadi path) di public/brand/, docs/design-system.md, shader halftone, dan pratinjau hero web.
- Audit Anti-Slop (dibaca dari GitHub dan diterapkan manual): 18 temuan di docs/anti-slop/, semua diperbaiki kecuali tanda pisah di judul log (keputusan pemilik).
- Kendala: versi pertama (hijau, tanpa maskot) ter-push tanpa persetujuan bertahap lalu dibatalkan dan dibuat ulang; kuota gambar pen.dev habis (maskot digambar vektor); shader lambat di kanvas (diuji lewat pratinjau web). Jembatan kacamata dihapus atas permintaan pemilik.
- Diperiksa manual: sebagian (pemilik memilih dari tampilan di pen.dev; kontras warna dihitung dengan rumus WCAG).

## Milestone 3 — Wireframe dan desain UI/UX (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: MCP Pen.dev, pratinjau web, skrip pemeriksa di kanvas.
- Tujuan: merancang 9 halaman wajib (wireframe, desktop 1440 px, HP 375 px) di Pen.dev dan mengekspornya ke docs/design/ (43 gambar) beserta docs/design/peta-tombol.md.
- Hasil: semua halaman dan 4 status pesanan punya tampilan sendiri. Produk peluncuran menjadi TaskFlow, GradeFlow, MoneyFlow (keputusan pemilik); bagian "Segera hadir" di beranda dihapus.
- Kendala: shader hero terlalu sempit (batas teks salah ukur), maskot tidak bergerak di kanvas (dibuat shader baru), hover lambat (dibuat pratinjau web), dan beberapa baris menyempit saat diubah ke HP (diperbaiki satu per satu). Catatan kerja Tahap 2 sempat hilang dari riwayat chat, jadi layar diperiksa ulang satu per satu.
- Diperiksa manual: sebagian. AI memeriksa dengan skrip (satu h1 per layar, lebar HP 375 px tanpa meluap, tombol minimal 44 px); gerak maskot hanya dinilai pemilik dengan mata.

## Milestone 4 — Setup framework, deployment, dan ganti nama ke Semestar (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: npm, Astro, Wrangler, browser, pencarian web; MCP Pen.dev untuk logo Semestar.
- Tujuan: memasang Astro 7 + Tailwind 4 + ESLint + Prettier, memutuskan Pages vs Workers, dan mengunggah halaman contoh ke Cloudflare Pages.
- Hasil: build dan lint lolos, halaman contoh dan /api/health online. **Cloudflare Pages** dipilih (roadmap meminta pages.dev dan folder functions/). Font dipasang lewat @fontsource-variable (tanpa Google Fonts).
- Ganti nama: `studora.pages.dev` sudah dipakai orang lain dan ada beberapa produk bernama Studora, jadi pemilik memilih **Semestar** (semester + star). Maskot diberi nama **Tara** (dari semesTAR). Logo dibuat ulang dengan SEME hitam dan STAR kobalt, lalu 43 gambar desain diekspor ulang.
- Deploy manual: repo kelompok tidak muncul di Cloudflare pemilik proyek (repo ada di akun pribadi anggota lain), dan project Direct Upload tidak bisa diubah jadi project Git. Pemilik memilih deploy manual dengan `npm run deploy`, dan kriteria "push memicu deploy otomatis" boleh tidak dipenuhi. Project percobaan `studora-2no` dihapus atas izin pemilik.
- Kendala lain: Astro butuh Node 22.23+ (ditambah .node-version); `npm audit` melaporkan celah sedang di paket alat pengembang (tidak ikut ke website, tidak dipaksa diperbaiki).
- Diperiksa manual: sebagian (lebar 1440 dan 375 px dicek; cek merek dagang PDKI belum dilakukan).

## Milestone 5 — Layout dan komponen dasar (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Astro, browser, skrip pemeriksa tautan.
- Tujuan: membuat Header, Footer, Button, ProductCard, Badge, Icon, Container, dan layout dasar dari design-system.md.
- Hasil: semua halaman yang ditautkan header dan footer sekarang ada. Halaman yang fiturnya belum jadi menampilkan "sedang dibuat" dengan jujur, bukan halaman kosong. Menu desktop mulai 1024 px, di bawahnya panel menu.
- Diperiksa manual: sebagian (semua halaman dicek di lebar 360 sampai 1280 px tanpa geser ke samping; HP sungguhan dan pembaca layar belum).

## Milestone 6 — Beranda, katalog, dan detail produk (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Astro, shader WebGL, browser, Lighthouse.
- Tujuan: memindahkan data produk ke src/data/products.json, membuat halaman detail dengan galeri, meta SEO, dan hero beranda bergerak (halftone WebGL + Tara menggelinding).
- Hasil: Lighthouse mobile 100/100/100/100 untuk beranda, katalog, dan detail (diukur di laptop). Gambar pratinjau masih gambar contoh buatan kode (diganti di Milestone 13). Deskripsi GradeFlow dan MoneyFlow ditulis AI dan belum dicek dengan isi file.
- Kendala: Performa beranda awalnya 70 karena shader digambar tanpa kartu grafis; diperbaiki dengan kanvas 2D di HP dan WebGL baru dinyalakan setelah halaman selesai dimuat.
- Revisi setelah deploy: tombol "Jeda animasi" dihapus atas permintaan pemilik. Ini pelanggaran aksesibilitas yang disengaja (WCAG 2.2.2); `prefers-reduced-motion` tetap menghentikan gerak. AI sempat salah mengartikan "terlalu lebar" sebagai lebar (maksud pemilik tinggi), jadi hero dikembalikan dan tingginya dibuat 520 px.
- Diperiksa manual: sebagian (belum dicoba: mode kurangi animasi sungguhan, perangkat tanpa WebGL).

## Milestone 7 — Keranjang dan form checkout (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Zod, Node, browser.
- Tujuan: keranjang di browser, halaman /keranjang dan /checkout, validasi Zod, dan Cloudflare Turnstile.
- Hasil: isi keranjang disimpan di localStorage (hanya slug, harga selalu dari products.json), tanpa akun. Form memvalidasi nama, email, dan centang refund dengan pesan galat yang jelas. Ketiga template dijadikan siapDijual (keputusan pemilik). Turnstile memakai kunci uji dulu.
- Keputusan: tanpa Zustand (isinya hanya beberapa slug); skema Zod dipisah supaya server memakai aturan yang sama.
- Diperiksa manual: sebagian (situs online dicek setelah deploy; HP sungguhan dan pembaca layar belum).

## Milestone 8 — Database dan manajemen pesanan (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Wrangler (D1), curl, browser.
- Tujuan: membuat database D1 dan endpoint `POST /api/orders` yang memeriksa isian dan Turnstile di server serta menghitung harga dari database.
- Hasil: lima tabel (products, orders, order_items, downloads, payment_events). Harga diambil dari tabel products, bukan dari browser. Nomor pesanan acak "SMT-" + 20 karakter. Pesanan berstatus pending dan tersimpan dalam satu batch.
- Kendala: server lokal lama di port 8788 menjawab tanpa .dev.vars (uji dipindah ke port 8790); pesan galat Zod masih bahasa Inggris (diganti).
- Keputusan: endpoint hanya menerima JSON (situs lain tidak bisa membuat pesanan lewat browser pengunjung); server menolak pesanan bila kunci Turnstile tidak ada.
- Deploy: migrasi dan seed online dijalankan, 2 pesanan uji pending dibiarkan sebagai jejak.

## Milestone 9 — Penyimpanan file dan pengiriman produk digital (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Wrangler (KV), curl, browser.
- Tujuan: penyimpanan file privat, endpoint unduhan bertoken, dan halaman /unduh/[token].
- Hasil: token 32 byte acak, **hanya hash SHA-256-nya yang disimpan**; satu token per template; berlaku 7 hari dan maksimal 5 unduhan (jatah dikurangi atomik, jadi klik bersamaan tidak bisa melewati batas). Skrip `dev:tandai-lunas` hanya bisa memakai database laptop.
- Kendala: R2 wajib kartu pembayaran, sedangkan pemilik tidak punya kartu. Diganti **Workers KV** (tanpa alamat publik sama sekali, jadi syarat "URL langsung tidak bisa dibuka" tetap terpenuhi). File `_headers` tidak terpasang di wrangler lokal, jadi referrer diatur lewat tag meta.
- Diperiksa manual: sebagian (10 permintaan bersamaan dengan jatah 5 menghasilkan tepat 5 berhasil; unduhan sukses online baru bisa dicoba setelah webhook jadi).

## Milestone 10 — Integrasi pembayaran Sumopod (Sandbox) (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Wrangler, API Sumopod sandbox, esbuild (uji modul), browser.
- Tujuan: mencoba API Sumopod sandbox, membuat modul pembayaran di balik antarmuka provider, dan menyambungkan checkout ke halaman bayar Sumopod.
- Hasil: bentuk jawaban asli dicatat di docs/sumopod-notes.md (biaya 0,7% + Rp 300). Modul `functions/lib/payments/` (Sumopod, tiruan untuk laptop). Pembeli diarahkan ke halaman bayar milik Sumopod; /pesanan/[nomor] versi sederhana dibuat sebagai alamat kembali.
- Kendala: Sumopod menolak alamat kembali http (localhost); nilai di `[vars]` wrangler.toml menimpa .dev.vars sehingga satu uji yang dimaksudkan tiruan malah membuat transaksi sandbox sungguhan (bukan uang asli), jadi `PAYMENT_PROVIDER` dihapus dari wrangler.toml; menghentikan tugas latar tidak mematikan proses wrangler di bawahnya.
- Pergantian project: nama merchant sandbox tertulis "Studora" dan tidak bisa diganti, jadi pemilik membuat project Sumopod baru "Semestar". Pelajaran: setelah mengganti secret Cloudflare Pages, harus `npm run deploy` lagi.
- Diperiksa manual: sebagian (23 kasus uji modul lolos; pemilik mengecek tab Payments di Sumopod).

## Milestone 11 — Webhook dan verifikasi pembayaran (14 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Wrangler, cloudflared, Sumopod sandbox.
- Tujuan: endpoint `POST /api/webhooks/sumopod` yang memeriksa keaslian, mencocokkan pesanan dan nominal, idempoten, dan membuat token unduhan saat lunas.
- Hasil: keaslian lewat header `X-Webhook-Token` (dibandingkan waktu-konstan); nominal dan payment_id dicocokkan; status `paid` hanya bisa datang dari webhook; surat ganda tetap menghasilkan satu token; setiap surat dicatat di payment_events beserta hasilnya (migrasi 0003).
- Bukti uji: 21 skenario surat buatan lolos, dan pembayaran sandbox sungguhan lewat terowongan cloudflared lolos (lunas dalam sekitar 1 detik, surat dikirim ulang tetap satu token). Surat `payment.failed` dan `payment.expired` yang asli belum pernah terlihat, jadi hanya diuji dengan surat buatan.
- Kendala: Sumopod tidak bisa mengirim ke localhost (dipakai cloudflared, dipasang atas izin pemilik); Save & Test pertama gagal 400 karena `order_id` diperiksa sebelum jenis kabar; terowongan ikut mati saat aplikasi dimulai ulang.
- Deploy: pesanan uji online 3 template menjadi paid dengan 3 token.

## Milestone 12 — Email, halaman status, dan cek pesanan (15 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Wrangler, API Brevo, browser.
- Tujuan: mengirim email berisi link unduhan setelah lunas, halaman status asli, dan form cek pesanan dengan pembatasan percobaan.
- Hasil: email lewat **Brevo** (Resend tanpa domain hanya bisa mengirim ke email pemilik akun). Link unduhan **hanya lewat email**, tidak ditampilkan di halaman. /pesanan/<nomor> menampilkan 4 status asli (menunggu bayar dengan pembaruan otomatis, lunas, gagal, kedaluwarsa). Tombol Kirim Ulang Email membuat token pengganti (maksimal 3 kali per jam per pesanan). /cek-pesanan memakai email + nomor + Turnstile, batas 10 percobaan per 15 menit per IP, dan pesan galat yang sama untuk semua kemungkinan salah.
- Kendala: Brevo menolak IP laptop (pemilik mematikan pemblokiran IP; konsekuensinya API key harus tetap rahasia); status tidak bisa menampilkan link karena hanya hash yang disimpan (diselesaikan dengan kirim ulang).
- Diperiksa manual: ya. Pemilik mengecek kotak masuk Gmail (masuk Kotak Masuk, bukan Spam) dan mengunduh dari HP setelah deploy.

## Milestone 13 — Produk nyata dan konten (15 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Python (openpyxl), PowerShell + Microsoft Excel, Wrangler, browser.
- Tujuan: membuat file template asli, gambar pratinjau, deskripsi, halaman kebijakan, dan "Hubungi Kami".
- Hasil: tiga file .xlsx asli (TaskFlow, GradeFlow, MoneyFlow, masing-masing 4 lembar, Rp 15.000, satu file untuk Excel dan Google Sheets). File asli tidak ada di repo (dibuat di luar repo, diunggah ke KV). Rumus diuji di Microsoft Excel: 170 pengecekan cocok dengan hitungan manual. 12 foto lembar (WebP) menggantikan gambar contoh. /kebijakan berisi Privasi, Syarat Pembelian, dan Refund (lapor file rusak paling lambat 7 hari). Email toko memakai Gmail khusus toko.
- Kendala: Excel menolak file buatan openpyxl karena `freeze_panes = None` meninggalkan pane rusak (lembar ringkasan tidak dibekukan); nomor langkah "1." memicu peringatan angka-sebagai-teks.
- Diperiksa manual: sebagian. Pemilik membuka ketiga file di Google Sheets ("berhasil") dan menguji email serta unduhan online ("Masuk, unduh jalan"). HP sungguhan dan pembaca layar belum.

## Milestone 14 — Keamanan dan pengujian (15 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: skrip cek-rahasia dan uji-webhook, Wrangler, browser.
- Tujuan: audit rahasia, header keamanan, batas percobaan, kunci Turnstile asli, dan skrip uji alur pembayaran.
- Hasil: `npm run cek:rahasia` memeriksa 89 file dan 32 commit riwayat (tidak ada rahasia). CSP tanpa `unsafe-inline`, frame-ancestors 'none', HSTS, dan header lain di public/_headers dan functions/api/_middleware.ts. Checkout dibatasi 10 pesanan per 15 menit per IP. `npm run uji:webhook`: 26 skenario lulus (tiruan) dan 20 lulus (sandbox asli). Hasil lengkap di docs/testing.md.
- Kendala: Cloudflare menggabungkan dua aturan Referrer-Policy (diperbaiki dengan `! Referrer-Policy`); skrip dan style tempelan akan diblokir CSP (Astro diatur tidak menempelkan); audit menandai token PALSU di skrip uji (dimasukkan daftar izin).
- Diperiksa manual: ya. Pemilik menguji alur lengkap di HP sungguhan (Samsung Internet): "semua lancar".

## Milestone 15 — Produksi, domain, SEO, dan Sumopod Live (15 sampai 16 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Wrangler, Chrome/Edge headless (gambar Open Graph), dashboard Cloudflare dan Sumopod (dikerjakan pemilik).
- Tujuan: sitemap, robots.txt, gambar Open Graph, domain sendiri, dan pembayaran sungguhan.
- SEO: /sitemap.xml dari products.json, /robots.txt, dan 4 gambar Open Graph 1200 × 630 dibuat dengan `npm run og:gambar` (Chrome/Edge headless, tanpa paket baru).
- Domain: KYC Live pertama **ditolak** ("Wajib menggunakan custom domain", syarat yang tidak tertulis di dokumentasi). Pemilik membeli **semestar.site** (Hostinger) dan memindahkan DNS ke Cloudflare karena alamat tanpa www tidak bisa memakai CNAME biasa. `functions/_middleware.ts` mengalihkan pages.dev dan www ke semestar.site (301), kecuali `/api/*` supaya webhook tidak terganggu.
- Live: KYC kedua disetujui. `[env.production]` di wrangler.toml memakai API dan secret Live, sedangkan laptop tetap sandbox. Pemilik memasang semua secret Live sendiri.
- Transaksi nyata: pesanan GradeFlow Rp 15.000 dibayar lewat QRIS (fee Rp 405, net Rp 14.595). Webhook awalnya ditolak 401 karena secret yang terpasang bukan token webhook Live (38 huruf, seharusnya 70); AI menemukannya dari tabel payment_events, pemilik memasang ulang, lalu pesanan lunas, email terkirim, dan file terunduh.
- Status: kriteria "satu pembelian nyata sampai file terunduh" dan "kunci sandbox tidak dipakai di produksi" **lulus**.
- Diperiksa manual: ya.

## Perapian folder dan ganti nama ke app1-Semestar (16 Desember 2026)
- Alat dan model: Claude Code, Opus 5.5. Alat: Git (git mv), npm.
- Tujuan: merapikan isi folder dan mengganti nama folder sesuai brand.
- Hasil: folder app1-Studora menjadi app1-Semestar; skrip dikelompokkan ke `skrip/` (db, keamanan, pembayaran, penyimpanan, seo); catatan.md pindah ke docs/. Lapisan teratas tinggal 5 folder plus README, AI-Log, dan file pengaturan yang wajib di sana. Perintah `npm run` tetap sama.
- Kendala: skrip menghitung akar folder dari lokasinya sendiri (diubah ke `../..`); audit riwayat git ditambah `:(top)app1-Studora` supaya commit lama ikut diperiksa.
- Bukti uji: build, lint, tsc, format:check, dan `npm run uji:webhook` (26 lulus) lolos.
- Tindak lanjut: pemilik perlu mengabari kelompok bahwa nama folder berubah.

## Perapian dokumentasi (16 Desember 2026)
- Alat dan model: Claude Code, Sonnet 5.5. Alat: Git.
- README diringkas dan dipasangi link **semestar.site** yang disorot; isi lamanya pindah ke docs/riwayat-readme.md. AI-Log ini juga diringkas; versi lengkapnya ada di docs/AI-Log-lengkap.md.

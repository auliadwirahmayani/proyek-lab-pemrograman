# Keputusan Teknis

Catatan: proyek berganti nama dari Studora ke **Semestar** di Milestone 4 (lihat poin 6).

Tanggal riset: 14 Desember 2026. Batas paket gratis bisa berubah; cek ulang sebelum peluncuran.

| Lapisan | Keputusan | Alasan | Sumber |
|---|---|---|---|
| Frontend | Astro | Toko didominasi halaman konten; cepat dan baik untuk SEO. | Keputusan proyek (roadmap) |
| Hosting + backend | Cloudflare (Pages + Functions untuk MVP) | Satu platform, gratis di awal, terhubung ke GitHub. Lihat catatan migrasi di bawah. | [Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/), [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) |
| Database | Cloudflare D1 | Native Cloudflare, SQLite sederhana. | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) |
| File privat | ~~Cloudflare R2~~ → **Workers KV** (Milestone 9, lihat poin 7) | File tanpa URL publik; diakses lewat Function dengan token. R2 butuh kartu pembayaran untuk diaktifkan, KV tidak. | [KV pricing](https://developers.cloudflare.com/kv/platform/pricing/), [KV limits](https://developers.cloudflare.com/kv/platform/limits/) |
| Email | Workers KV | 1 GB penyimpanan, 100.000 baca dan 1.000 tulis per hari; maksimal 25 MiB per file. Tanpa kartu. | File template kecil (beberapa ratus KB); satu unduhan = satu baca. Aman. |
| Resend | API sederhana, paket gratis cukup untuk volume kecil. | [Resend pricing](https://resend.com/pricing) |
| Pembayaran | Sumopod Managed Payment, di balik modul provider | Keputusan proyek; modul terpisah agar mudah diganti. | `docs/sumopod-notes.md` |
| Validasi | Zod | Satu skema untuk browser dan server. | Roadmap |
| UI | Tailwind CSS | Mudah dibuat khas. | Roadmap |

## Batas paket gratis (hasil riset)

| Layanan | Batas gratis | Dampak untuk Semestar |
|---|---|---|
| Pages Functions | Berbagi kuota Workers Free: 100.000 request per hari, reset 00.00 UTC. Aset statis gratis dan tak terbatas. | Cukup untuk toko kecil; hanya checkout, webhook, dan download yang memanggil Function. |
| Pages | 20.000 file per project, 500 build per bulan. | Aman. |
| D1 | 5 juta baris dibaca dan 100.000 baris ditulis per hari; 5 GB total; 500 MB per database; 10 database. Sejak 1 September 2026 query gagal bila melewati batas harian. | Sangat longgar untuk pesanan skala kecil. Tambah index menambah baris tulis. |
| R2 | 10 GB-bulan, 1 juta operasi Class A dan 10 juta Class B per bulan, egress gratis. Hanya Standard storage. | File spreadsheet kecil; aman. |
| Resend | 3.000 email per bulan, maksimal 100 per hari, 3 domain. | Cukup untuk awal. Lebih dari 100 pembeli per hari akan terblokir. Pro mulai 20 dolar AS per bulan. |

## Catatan dan risiko

1. **Pages vs Workers (diputuskan di Milestone 4, 14 Desember 2026): Cloudflare Pages.** Dokumentasi Cloudflare menyarankan proyek baru memakai Workers dan menyebut fitur baru difokuskan ke Workers, tetapi Pages tetap didukung dan sudah punya semua yang dibutuhkan Semestar (Functions, D1, R2, secret, root directory untuk monorepo, build watch paths). Pages dipilih karena kriteria roadmap meminta URL pages.dev dan folder `functions/`. Website dibuat statis (Astro `output: "static"`) dan kode server ditulis di `functions/` tanpa adapter, jadi pindah ke Workers nanti hanya mengganti cara deploy dan pembungkus fungsi, bukan halaman. Sumber: [Workers best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/), [Migrate from Pages to Workers](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/), [Pages monorepos](https://developers.cloudflare.com/pages/configuration/monorepos/), [Build watch paths](https://developers.cloudflare.com/pages/configuration/build-watch-paths/).
   - **Repo bersama:** aplikasi GitHub "Cloudflare Workers and Pages" harus dipasang oleh pemilik repo (akun auliadwirahmayani), dengan repo `proyek-lab-pemrograman` dicentang di Repository access. Satu repo juga tidak boleh dihubungkan ke dua akun Cloudflare berbeda, jadi anggota lain yang ingin deploy dari repo yang sama perlu dikoordinasikan. Sumber: [GitHub integration](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/), [Troubleshooting](https://developers.cloudflare.com/pages/configuration/git-integration/troubleshooting/).
   - **Hasil percobaan (Milestone 4):** setelah pemilik repo memasang aplikasinya, repo kelompok tetap tidak muncul di daftar Cloudflare akun pemilik proyek. Dugaan: repo ada di akun pribadi (bukan organisasi) dan pemilik proyek hanya kolaborator, sehingga Cloudflare tidak menampilkannya. Dugaan ini belum dipastikan dari dokumentasi resmi.
   - **Keputusan: deploy manual** dengan `npm run deploy` (Wrangler, Direct Upload) ke project `semestar`. Alternatif yang ditolak: fork + GitHub Actions sinkron (menyalin folder anggota lain ke akun pribadi, butuh token Cloudflare di GitHub, project harus dihapus dan dibuat ulang, jadwal Actions bisa mati sendiri) dan memindahkan repo ke organisasi GitHub (berdampak ke 4 anggota lain). Risiko deploy manual: lupa deploy, dan isi laptop yang belum di-commit ikut tayang; diatasi dengan urutan pull → build/lint → commit/push → deploy di README.
   - **Pengaturan project (bila nanti Git integration memungkinkan):** Root directory `app1-Studora`, build command `npm run build`, output `dist`, build watch paths include `app1-Studora/*`, supaya push anggota lain tidak membangun ulang Semestar.
2. **Webhook sebagai satu-satunya sumber status** karena belum ada endpoint cek status (lihat `sumopod-notes.md`). Webhook harus idempoten dan diverifikasi.
3. **Domain pengirim Resend:** perlu dicek apakah pengiriman ke pembeli sungguhan mensyaratkan domain terverifikasi. Belum diverifikasi di riset ini; periksa di Milestone 10.
4. **Link website untuk KYC Sumopod** menuntut situs sudah online (lihat `sumopod-notes.md`).
5. Rahasia (API key, secret webhook, kunci Resend) hanya di `.dev.vars` dan secret Cloudflare, tidak di repo.
6. **Nama dan alamat website (Milestone 4):** alamat `studora.pages.dev` sudah dipakai project Cloudflare orang lain, dan pencarian web menemukan beberapa produk pelajar bernama Studora (salah satunya aplikasi belajar AI di App Store). Pemilik memutuskan ganti nama menjadi **Semestar** (semester + star; bintangnya Dora). Alamat resmi: `https://semestar.pages.dev`. Project lama `studora-2no.pages.dev` hanya percobaan pertama. Pencarian "Semestar" tidak menemukan produk dengan nama sama, tetapi itu baru satu kali pencarian web, bukan cek merek dagang (PDKI).
7. **Penyimpanan file: Workers KV, bukan R2 (Milestone 9, 14 Desember 2026).** Roadmap meminta bucket R2 privat. Saat dicoba, Wrangler menolak dengan "Please enable R2 through the Cloudflare Dashboard", dan halaman aktivasi R2 meminta kartu atau PayPal, walau biayanya $0 selama di bawah jatah gratis. Pemilik proyek tidak punya kartu atas nama sendiri, jadi dipakai Workers KV yang sudah bisa dipakai di akun tanpa kartu. Syarat keamanan roadmap tetap terpenuhi, bahkan lebih ketat: KV tidak punya alamat publik sama sekali (R2 bisa diberi alamat publik bila salah setel), sehingga file hanya bisa diambil lewat `functions/api/download.ts` dengan token. Kekurangan KV dibanding R2: batas 25 MiB per file dan 1.000 tulis per hari (tidak masalah untuk file spreadsheet yang jarang diganti), dan file yang baru diganti bisa butuh beberapa saat sebelum terlihat di semua lokasi (KV tidak langsung sinkron). Angka batas dicek di halaman KV limits dan KV pricing Cloudflare (diperbarui Oktober dan November 2026). Bahwa KV bisa dipakai tanpa kartu dibuktikan dari akun ini: `wrangler kv namespace list` berjalan tanpa diminta mengaktifkan apa pun, sedangkan perintah R2 ditolak. Pindah ke R2 nanti cukup mengganti binding di `wrangler.toml`, tipe `env.FILES`, satu baris pengambilan file, dan skrip `penyimpanan/unggah-file.mjs`.

# Keputusan Teknis

Tanggal riset: 14 Desember 2026. Batas paket gratis bisa berubah; cek ulang sebelum peluncuran.

| Lapisan | Keputusan | Alasan | Sumber |
|---|---|---|---|
| Frontend | Astro | Toko didominasi halaman konten; cepat dan baik untuk SEO. | Keputusan proyek (roadmap) |
| Hosting + backend | Cloudflare (Pages + Functions untuk MVP) | Satu platform, gratis di awal, terhubung ke GitHub. Lihat catatan migrasi di bawah. | [Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/), [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) |
| Database | Cloudflare D1 | Native Cloudflare, SQLite sederhana. | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) |
| File privat | Cloudflare R2 | File tanpa URL publik; diakses lewat Function dengan token. Egress gratis. | [R2 pricing](https://developers.cloudflare.com/r2/pricing/) |
| Email | Resend | API sederhana, paket gratis cukup untuk volume kecil. | [Resend pricing](https://resend.com/pricing) |
| Pembayaran | Sumopod Managed Payment, di balik modul provider | Keputusan proyek; modul terpisah agar mudah diganti. | `docs/sumopod-notes.md` |
| Validasi | Zod | Satu skema untuk browser dan server. | Roadmap |
| UI | Tailwind CSS | Mudah dibuat khas. | Roadmap |

## Batas paket gratis (hasil riset)

| Layanan | Batas gratis | Dampak untuk Studora |
|---|---|---|
| Pages Functions | Berbagi kuota Workers Free: 100.000 request per hari, reset 00.00 UTC. Aset statis gratis dan tak terbatas. | Cukup untuk toko kecil; hanya checkout, webhook, dan download yang memanggil Function. |
| Pages | 20.000 file per project, 500 build per bulan. | Aman. |
| D1 | 5 juta baris dibaca dan 100.000 baris ditulis per hari; 5 GB total; 500 MB per database; 10 database. Sejak 1 September 2026 query gagal bila melewati batas harian. | Sangat longgar untuk pesanan skala kecil. Tambah index menambah baris tulis. |
| R2 | 10 GB-bulan, 1 juta operasi Class A dan 10 juta Class B per bulan, egress gratis. Hanya Standard storage. | File spreadsheet kecil; aman. |
| Resend | 3.000 email per bulan, maksimal 100 per hari, 3 domain. | Cukup untuk awal. Lebih dari 100 pembeli per hari akan terblokir. Pro mulai 20 dolar AS per bulan. |

## Catatan dan risiko

1. **Pages vs Workers:** dokumentasi Cloudflare menyarankan proyek baru memakai Workers (dengan static assets). Keputusan final di Milestone 4 setelah cek langkah setup terbaru. Struktur kode dibuat tidak terikat ke salah satunya.
2. **Webhook sebagai satu-satunya sumber status** karena belum ada endpoint cek status (lihat `sumopod-notes.md`). Webhook harus idempoten dan diverifikasi.
3. **Domain pengirim Resend:** perlu dicek apakah pengiriman ke pembeli sungguhan mensyaratkan domain terverifikasi. Belum diverifikasi di riset ini; periksa di Milestone 10.
4. **Link website untuk KYC Sumopod** menuntut situs sudah online (lihat `sumopod-notes.md`).
5. Rahasia (API key, secret webhook, kunci Resend) hanya di `.dev.vars` dan secret Cloudflare, tidak di repo.

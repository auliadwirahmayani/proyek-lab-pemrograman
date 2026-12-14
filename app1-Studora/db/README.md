# db/

Skema dan migrasi database Cloudflare D1 untuk Semestar (Milestone 8).

- Nama database: `semestar-db` (region Asia-Pasifik). Di kode server dipanggil lewat `env.DB` (lihat `wrangler.toml`).
- `migrations/`: file SQL berurutan (`0001_...`, `0002_...`). File yang sudah dijalankan di database online **jangan diubah**; perubahan skema ditulis sebagai file baru.
- `seed-produk.mjs`: menyalin nama, harga, dan `siapDijual` dari `src/data/products.json` ke tabel `products`. Server menghitung harga dari tabel ini, jadi jalankan lagi setiap kali harga di `products.json` berubah.

| Perintah (dari folder `app1-Studora`) | Fungsi |
|---|---|
| `npm run db:migrate:local` | Membuat/memperbarui tabel di database laptop (`.wrangler/`) |
| `npm run db:seed:local` | Mengisi tabel `products` di laptop dari `products.json` |
| `npm run db:migrate:remote` | Sama, untuk database online (butuh login Cloudflare) |
| `npm run db:seed:remote` | Sama, untuk database online |

Semua perintah aman diulang: Wrangler mencatat migrasi yang sudah jalan di tabel `d1_migrations` dan melewatinya, dan seed memakai upsert.

## Tabel

| Tabel | Isi |
|---|---|
| `products` | Daftar harga resmi (slug, nama, harga, boleh dibeli atau tidak). |
| `orders` | Satu pesanan: nomor acak, nama, email, total hitungan server, status (`pending`, `paid`, `failed`, `expired`), batas bayar 24 jam. |
| `order_items` | Template di setiap pesanan, dengan salinan nama dan harga saat dibeli. |
| `downloads` | Akses unduhan (Milestone 9). Hanya hash token yang disimpan. |
| `payment_events` | Catatan setiap webhook pembayaran (Milestone 11), termasuk yang ditolak. |

Alasan setiap kolom ditulis sebagai komentar di `migrations/0001_skema_awal.sql`.

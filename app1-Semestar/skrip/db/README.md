# skrip/db/

Skema dan migrasi database Cloudflare D1 untuk Semestar (Milestone 8).

- Nama database: `semestar-db` (region Asia-Pasifik). Di kode server dipanggil lewat `env.DB` (lihat `wrangler.toml`).
- `migrations/`: file SQL berurutan (`0001_...`, `0002_...`). File yang sudah dijalankan di database online **jangan diubah**; perubahan skema ditulis sebagai file baru.
- `seed-produk.mjs`: menyalin nama, harga, dan `siapDijual` dari `src/data/products.json` ke tabel `products`. Server menghitung harga dari tabel ini, jadi jalankan lagi setiap kali harga di `products.json` berubah.

| Perintah (dari folder `app1-Semestar`) | Fungsi |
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
| `orders` | Satu pesanan: nomor acak, nama, email, total hitungan server, status (`pending`, `paid`, `failed`, `expired`), batas bayar 24 jam. Sejak Milestone 10 juga `payment_id` (nomor transaksi Sumopod) dan `payment_url` (halaman bayar Sumopod, migrasi `0002_payment_url.sql`), diisi `POST /api/orders` setelah transaksi QRIS dibuat. |
| `order_items` | Template di setiap pesanan, dengan salinan nama dan harga saat dibeli. |
| `downloads` | Akses unduhan (Milestone 9): satu baris per template dalam pesanan. Hanya hash SHA-256 token yang disimpan; batas 5 unduhan dan berlaku 7 hari. Dibaca `functions/api/download.ts`. |
| `payment_events` | Catatan setiap webhook pembayaran (Milestone 11), termasuk yang ditolak: jenis kabar, nominal, asli atau tidak (`verified`), isi mentah, dan hasil penanganannya (`result`, migrasi `0003_payment_events_result.sql`, misalnya `lunas-token-2`, `sudah-lunas`, `ditolak-nominal`). Surat yang tidak terbukti asli hanya disimpan 2.000 huruf pertamanya. |

Alasan setiap kolom ditulis sebagai komentar di file `migrations/`.

Sejak Milestone 11, pesanan online menjadi `paid` (dan baris `downloads` dibuat) hanya oleh `functions/api/webhooks/sumopod.ts`.

## Uji unduhan di laptop (Milestone 9)

Di situs online, status `paid` hanya boleh datang dari webhook pembayaran (Milestone 11). Untuk menguji unduhan sebelum itu, pakai skrip khusus laptop:

1. `npm run build`, lalu `npx wrangler pages dev --port 8790`.
2. Buat pesanan lewat `/checkout` di http://localhost:8790.
3. `npm run file:contoh` dan `npm run file:upload:local` (sekali saja).
4. `npm run dev:tandai-lunas -- terbaru`: pesanan `pending` terbaru jadi `paid`, lalu tautan `/unduh/<token>` dicetak di layar. Token hanya tampil sekali; menjalankan ulang untuk pesanan yang sama membuat token baru dan mengulang hitungan unduhan.

Skrip ini selalu memakai `--local` dan menolak bila diberi `--remote`.

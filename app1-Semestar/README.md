# SEMESTAR

*Organize Your College Life.*

> ## 🌐 Website: **[semestar.site](https://semestar.site)**
>
> Buka, pilih template, bayar lewat QRIS, dan file langsung dikirim ke email.

Semestar (sebelumnya bernama Studora) adalah toko digital yang menjual template produktivitas untuk pelajar dan mahasiswa dalam bentuk spreadsheet (Excel dan Google Sheets). Pembeli tidak perlu membuat akun: pilih produk, isi nama dan email, bayar lewat QRIS, lalu terima akses download yang aman.

**Pengembang:** Mayra Nabila Kinasih (Kelompok 6, Lab Pemrograman)

## Produk

| Template | Harga |
|---|---|
| TaskFlow | Rp 15.000 |
| GradeFlow | Rp 15.000 |
| MoneyFlow | Rp 15.000 |
| StudyFlow | Segera hadir |
| Student Bundle | Segera hadir |

## Teknologi

Astro 7 (statis) + Tailwind CSS 4, Cloudflare Pages + Pages Functions (`functions/`), D1, Workers KV, Brevo (email), dan Sumopod Managed Payment (QRIS). Alasan setiap pilihan ada di [`docs/keputusan-teknis.md`](docs/keputusan-teknis.md).

## Status

Milestone 15 selesai: website sudah online di domain sendiri **[semestar.site](https://semestar.site)** dengan pembayaran QRIS sungguhan (Sumopod Live). Alamat lama `semestar.pages.dev` otomatis dialihkan ke sana.

Sudah jadi: beranda dan katalog, halaman detail, keranjang dan checkout tanpa akun, pesanan di database, pembayaran QRIS, webhook, email link unduhan, cek pesanan, kebijakan, keamanan (Turnstile, batas percobaan, header), dan SEO (sitemap, Open Graph).

Riwayat lengkap tiap milestone: [`docs/riwayat-readme.md`](docs/riwayat-readme.md) dan [`AI-Log.md`](AI-Log.md). Hasil uji: [`docs/testing.md`](docs/testing.md).

## Cara menjalankan

Butuh Node.js 22.23 atau lebih baru (lihat `.node-version`). Semua perintah dijalankan dari folder `app1-Semestar`.

| Perintah | Fungsi |
|---|---|
| `npm install` | Memasang semua paket |
| `npm run dev` | Website di http://localhost:4321 (tanpa `functions/`) |
| `npm run build` | Membuat versi siap online di `dist/` |
| `npm run pages:dev` | Website beserta `functions/` di http://localhost:8788 (build dulu) |
| `npm run lint` / `npm run format` | Cek dan rapikan kode |
| `npm run deploy` | Build lalu upload ke Cloudflare Pages (perlu `npx wrangler login`) |

Perintah lain (database, file template, uji webhook, gambar Open Graph, audit rahasia) ada di [`docs/riwayat-readme.md`](docs/riwayat-readme.md) dan di `package.json`.

### Urutan aman setiap ada perubahan

1. `git pull`, lalu kerjakan perubahan.
2. `npm run build` dan `npm run lint` harus lolos.
3. Commit dan push (hanya isi `app1-Semestar`).
4. `npm run deploy`. Selalu setelah push, karena yang di-upload adalah isi laptop.

## Struktur folder

```
app1-Semestar/
├── docs/       catatan, keputusan teknis, hasil uji, desain
├── functions/  kode server (Cloudflare Pages Functions)
├── public/     file statis: logo, gambar pratinjau, _headers, robots.txt
├── skrip/      skrip bantu: db, keamanan, pembayaran, penyimpanan, seo
├── src/        halaman dan komponen website (Astro)
└── file pengaturan (package.json, astro.config.mjs, wrangler.toml, dll.)
    wajib di lapisan teratas karena alat-alatnya mencari di sana
```

Penjelasan isi `src/`, `functions/`, dan pengaturan rahasia (`.dev.vars`, secret Cloudflare) ada di [`docs/riwayat-readme.md`](docs/riwayat-readme.md).

**Rahasia** (API key, token) tidak boleh masuk repo: simpan di `.dev.vars` (laptop) dan secret Cloudflare (online).

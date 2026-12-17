# BukuBalik — Rencana Milestone

1. **[Selesai] Frontend & data demo** — Landing page, katalog (cari, filter, urut), detail buku, form jual/edit/hapus dengan unggah foto, wishlist, ajukan/terima/tolak tukar, dasbor (ringkasan, listing, wishlist, tukar, transaksi, profil), dialog pesan & laporan, halaman masuk/daftar. 16 buku demo berlabel "Demo". Status disimpan di localStorage (`src/lib/demo-store.ts`).
2. **Database & RLS** — Tabel profiles, books, categories, wishlists, exchange_requests, transactions, conversations, messages, notifications, reports dengan relasi, indeks, dan RLS; seed data demo dengan `is_demo = true`. Ganti `src/lib/catalog.ts` dan `demo-store.ts` dengan kueri.
3. **Autentikasi nyata** — Daftar, masuk, keluar, rute terproteksi (dasbor, jual), profil tersimpan.
4. **Penyimpanan foto** — Unggah foto buku ke object storage (saat ini data URL lokal).
5. **Pesan** — Percakapan pembeli–penjual tersimpan, notifikasi; WhatsApp sudah aktif untuk listing non-demo.
6. **Dasbor admin** — Kelola pengguna, listing, laporan, moderasi dengan otorisasi berbasis peran.
7. **Monetisasi** — Biaya layanan, BukuBalik Plus, donasi, integrasi QRIS (tanpa simulasi pembayaran sukses).
8. **Dokumen deploy** — `.env.example`, konfigurasi tambahan bila diperlukan.

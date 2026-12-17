# KantinOrder

**Platform pemesanan makanan kantin kampus secara online.** KantinOrder membantu mahasiswa melihat menu, memesan sebelum datang, memilih waktu pengambilan, dan memantau status pesanan.

## Akses Aplikasi Online

**Website:** https://kantinorder-zeta.vercel.app/

Dosen, penguji, dan pengguna dapat membuka website langsung melalui browser desktop maupun ponsel. Tidak perlu menginstal Python atau aplikasi tambahan untuk mencoba sisi pelanggan.

### Panduan mencoba aplikasi
1. Buka https://kantinorder-zeta.vercel.app/.
2. Jelajahi katalog makanan dan minuman.
3. Gunakan pencarian atau filter kategori.
4. Tambahkan menu ke keranjang dan atur jumlahnya.
5. Lanjutkan ke checkout.
6. Isi informasi pemesan dan pilih waktu pengambilan.
7. Selesaikan pemesanan dan simpan kode pesanan.
8. Buka halaman **Lacak Pesanan** (`/track`) dan masukkan kode pesanan.

> **Catatan pengujian:** Menu awal merupakan data simulasi/demo, bukan bukti kerja sama dengan kantin sungguhan. Pesanan percobaan bukan transaksi riil. Untuk uji operasional, penjual perlu memasukkan menu, harga, dan stok kantin sebenarnya.

**Akses Dashboard Penjual**

Login: https://kantinorder-zeta.vercel.app/login

Dashboard penjual digunakan untuk mengelola pesanan, memperbarui status pesanan, serta mengelola menu, harga, kategori, dan stok.

Akun demonstrasi tersedia melalui pengelola proyek untuk keperluan pengujian akademik. Kredensial diberikan secara terbatas dan tidak dipublikasikan dalam repository.

## Tampilan Aplikasi

Berikut dokumentasi visual aplikasi KantinOrder pada sisi pelanggan dan penjual.

### Halaman Pelanggan

Halaman utama untuk melihat katalog makanan dan minuman, mencari menu, dan melakukan pemesanan.

![Halaman pelanggan KantinOrder](docs/screenshots/01-halaman-pelanggan.png)

### Dashboard Penjual (Seller Studio)

Dashboard untuk memantau pesanan masuk, melihat ringkasan operasional, dan memperbarui status pesanan.

![Dashboard penjual KantinOrder](docs/screenshots/02-dashboard-penjual.png)

### Kelola Menu

Halaman untuk menambahkan menu, mengubah harga, mengatur stok, dan mengelola ketersediaan menu.

![Kelola menu KantinOrder](docs/screenshots/03-kelola-menu.png)
## Fitur Utama

### Sisi pelanggan
- Katalog menu makanan dan minuman.
- Pencarian menu dan filter kategori.
- Keranjang dengan pengaturan jumlah dan validasi stok.
- Checkout dan pemilihan waktu pengambilan.
- Kode konfirmasi dan pelacakan status pesanan.

### Sisi penjual
- Dashboard pesanan dan detail item.
- Menerima, menolak, dan memperbarui status pesanan.
- Pengelolaan menu, harga, kategori, dan stok.
- Pengembalian stok otomatis ketika pesanan ditolak.

### Keamanan dan keandalan
- Password disimpan dalam bentuk hash.
- Proteksi CSRF pada operasi perubahan data.
- Pembatasan percobaan login.
- Header keamanan HTTP.
- Transaksi database untuk menjaga konsistensi pesanan dan stok.

## Teknologi
- Python dan Flask
- HTML, CSS, dan JavaScript
- SQLite untuk pengembangan lokal dan pengujian
- PostgreSQL untuk penyimpanan persisten pada deployment
- Vercel untuk hosting aplikasi

## Menjalankan Secara Lokal (Windows)

Jalankan dari folder repository:

```powershell
cd app5-KantinOrder
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
py app.py
```

Buka http://127.0.0.1:5000. Database SQLite lokal dan menu demo dibuat otomatis saat aplikasi pertama kali dijalankan.

## Pengujian Otomatis

Jalankan dari dalam folder `app5-KantinOrder`:

```powershell
python -m unittest discover -s tests -v
```

Pengujian mencakup endpoint, katalog, keranjang, checkout, validasi, keamanan dasar, perubahan status pesanan, dan perilaku database. Hasil terbaru harus merujuk pada eksekusi aktual.

## Deployment dan Konfigurasi Produksi

- **Root Directory Vercel:** `app5-KantinOrder`.
- Deployment membutuhkan PostgreSQL persisten.
- Variabel lingkungan mencakup `SECRET_KEY` dan konfigurasi koneksi PostgreSQL seperti `DATABASE_URL` atau variabel lain yang didukung kode.
- `ADMIN_PASSWORD` digunakan sebagai password awal ketika akun administrator dibuat pertama kali.
- Simpan nilai rahasia hanya di Environment Variables layanan hosting, bukan di source code atau README.

SQLite lokal tidak digunakan sebagai penyimpanan transaksi produksi pada Vercel karena filesystem serverless bersifat sementara (*ephemeral*). Gunakan PostgreSQL persisten untuk data produksi.

## Batasan Saat Ini

- Belum ada pembayaran online atau payment gateway. Pembayaran dilakukan langsung di kantin saat pengambilan.
- Belum ada akun pelanggan.
- Belum ada notifikasi WhatsApp atau email otomatis.
- Belum ada integrasi mitra kantin nyata yang terkonfirmasi.
- Menu awal masih data simulasi dan perlu diganti dengan data kantin sebenarnya sebelum uji operasional.
- Kesiapan operasional dengan kantin sungguhan masih memerlukan uji coba bersama penjual dan pelanggan.

## Identitas Proyek

**KantinOrder** dikembangkan oleh **Ray Michael Surya** sebagai salah satu dari lima produk dalam proyek Kelompok 6, mata kuliah Lab Pemrograman, Program Studi Bisnis Digital, Fakultas Ekonomika dan Bisnis, Universitas Diponegoro, 2026.

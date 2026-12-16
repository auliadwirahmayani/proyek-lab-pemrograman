# KantinOrder

Aplikasi web pre-order makanan kantin kampus sebelum pembeli datang. Dibangun dengan Flask, SQLite (pengembangan lokal) / PostgreSQL (produksi serverless), HTML, dan CSS.

**Status:** prototype siap uji coba pengguna; menu awal adalah data simulasi hingga penjual menginput menu kantin sebenarnya.

## Fitur Utama
- **Sisi Pelanggan:**
  - Katalog menu dengan pencarian nama/deskripsi, filter kategori, dan indikator jumlah di keranjang.
  - Keranjang belanja dengan stepper jumlah, pembaruan ringkasan dinamis, dan validasi stok langsung.
  - Checkout dengan pilihan waktu pengambilan cepat (15 menit hingga 2 hari ke depan, zona waktu WIB) dan transaksi atomik.
  - Tiket konfirmasi pesanan (`/order/<code>`), salin kode satu klik, pembaruan status otomatis tiap 15 detik, dan halaman **Lacak Pesanan** (`/track`).
- **Sisi Penjual (Seller Studio):**
  - Dashboard pesanan (`/admin`) dengan ringkasan KPI, filter status, pencarian kode/nama, rincian item, tombol aksi cepat satu klik, dan pengembalian stok otomatis saat pesanan ditolak.
  - Manajemen inventaris menu (`/admin/menu`) untuk menambah, mencari, mengubah, menyembunyikan, dan menghapus menu.
- **Keamanan & Kompatibilitas:**
  - Password hash (`werkzeug.security`), proteksi CSRF pada seluruh mutasi, pembatasan percobaan login gagal berbasis database, validasi redirect `next`, dan header keamanan HTTP.
  - Adaptor database ganda di [db.py](db.py): SQLite lokal untuk pengembangan/pengujian dan PostgreSQL (`DATABASE_URL` / `POSTGRES_URL`) untuk produksi persisten di Vercel.

## Menjalankan Secara Lokal (Windows)
```powershell
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
py app.py
```
Buka `http://127.0.0.1:5000`. Database lokal `kantinorder.db` dan menu demo dibuat otomatis.

## Pengujian Otomatis
```powershell
python -m unittest discover -s tests -v
```

## Deployment Gratis ke Vercel + PostgreSQL Persisten
SQLite lokal **tidak** digunakan pada deployment Vercel karena sistem berkas serverless bersifat sementara (*ephemeral*). Aplikasi secara otomatis menolak berjalan di Vercel tanpa `DATABASE_URL` / `POSTGRES_URL` agar data pesanan tidak hilang.

1. Buat project baru di **Vercel** dan hubungkan ke repositori GitHub (`Root Directory`: `app5-KantinOrder`).
2. Tambahkan database **PostgreSQL gratis** melalui Vercel Marketplace (misalnya **Neon** atau **Supabase** paket gratis) sehingga environment variable `DATABASE_URL` / `POSTGRES_URL` terpasang otomatis.
3. Tambahkan Environment Variables di Vercel Project Settings:
   - `SECRET_KEY`: string acak panjang (minimal 32 karakter).
   - `ADMIN_PASSWORD`: password akun `admin` yang kuat sebelum publikasi.
4. Deploy. Entrypoint [api/index.py](api/index.py) dan [vercel.json](vercel.json) akan mengarahkan seluruh rute ke Flask dan menginisialisasi tabel PostgreSQL secara otomatis saat permintaan pertama.

## Akun Demo Lokal
Username `admin`, password bawaan `kantin123`. Hanya untuk demo lokal. Wajib ganti `ADMIN_PASSWORD` dan `SECRET_KEY` sebelum dipublikasikan ke internet.

## Batasan yang Belum Tersedia
Belum ada pembayaran online (pembayaran dilakukan langsung di kantin saat pengambilan), akun pelanggan, notifikasi WhatsApp/email otomatis, atau dukungan multi-kantin.

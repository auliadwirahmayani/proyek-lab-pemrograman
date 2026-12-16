# KantinOrder

Prototype demo aplikasi pemesanan makanan kantin kampus sebelum pembeli datang. Dibangun dengan Flask, SQLite, HTML, dan CSS.

**Status:** prototype demo, belum terhubung dengan kantin/tenant sungguhan. Menu awal adalah data simulasi.

## Fitur
- Katalog menu, harga, kategori, dan stok.
- Keranjang belanja dan checkout.
- Pemilihan waktu pengambilan (minimal 15 menit dari sekarang, maksimal 2 hari).
- Nomor pesanan dan halaman konfirmasi.
- Pengurangan stok ketika pesanan berhasil dibuat.
- Dashboard penjual untuk memperbarui status pesanan.
- Penjual dapat menambah dan mengubah menu, harga, stok, dan ketersediaan.
- Password disimpan menggunakan hash.

## Menjalankan di Windows
```powershell
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
py app.py
```
Buka http://127.0.0.1:5000. Database dan menu demo dibuat otomatis.

## Akun demo
Username `admin`, password awal `kantin123`. Hanya untuk demo lokal. Atur `ADMIN_PASSWORD` dan `SECRET_KEY` sebelum deployment. Jika database sudah terbentuk, mengganti environment variable tidak mengubah akun lama. Hapus `kantinorder.db` untuk reset data demo (semua transaksi lokal akan terhapus).

## Alur demo
1. Tambahkan menu ke keranjang.
2. Isi nama, kontak, dan waktu pengambilan.
3. Simpan nomor pesanan.
4. Masuk ke `/login` sebagai penjual.
5. Ubah status: Diterima → Sedang disiapkan → Siap diambil → Selesai.
6. Kelola menu di `/admin/menu`.

## Batasan yang belum selesai
Belum ada pembayaran online, akun pelanggan, notifikasi WhatsApp/email, multi-kantin, deployment, atau uji coba dengan mitra nyata. Jangan mengklaim transaksi demo sebagai penjualan nyata. Sebelum deployment publik perlu penambahan perlindungan CSRF, pembatasan percobaan login, konfigurasi secret dan HTTPS, serta pengujian keamanan dan alur pengguna.

# Fitur MVP dan User Stories

## Produk peluncuran

**TaskFlow, GradeFlow, dan MoneyFlow** (diubah pemilik di Milestone 3, 14 Desember 2026; sebelumnya hanya TaskFlow). Ketiganya tampil berjejer di beranda dan katalog dan bisa dibeli. StudyFlow dan Student Bundle belum ditampilkan sama sekali (tidak ada bagian "Segera hadir"). Konsekuensi: file GradeFlow dan MoneyFlow harus siap di Milestone 13, dan keranjang bisa berisi lebih dari satu template.

## Harga

**Rp 15.000** per TaskFlow (harga peluncuran). Harga GradeFlow dan MoneyFlow belum ditetapkan; desain Milestone 3 sementara memakai Rp 15.000. Ini asumsi awal, belum diuji ke pasar; bisa dinaikkan setelah ada pembeli dan ulasan.

| Metode | Biaya | Diterima penjual | Potongan |
|---|---|---|---|
| QRIS (0,7% + Rp 300) | Rp 405 | Rp 14.595 | 2,7% |
| QRIS Instant (1,5% + Rp 300) | Rp 525 | Rp 14.475 | 3,5% |

Catatan: penarikan dana dikenai Rp 2.500 per permintaan (minimum contoh Rp 12.500). Menarik setelah 1 penjualan menghilangkan sekitar 17%; menunggu sekitar 10 penjualan (sekitar Rp 146.000) hanya sekitar 1,7%. Jadi tarik setelah beberapa penjualan terkumpul.

Alasan Rp 15.000: produk pertama belum punya ulasan, jadi harga rendah memudahkan pembelian awal. Menaikkan harga nanti lebih mudah daripada menurunkannya. Biaya tetap Rp 300 menjadi sekitar 2% dari harga. Perbandingan dengan template serupa di marketplace belum diverifikasi.

## Kebijakan refund (disetujui pemilik, Milestone 13)

Produk digital tidak dapat dikembalikan setelah diunduh, kecuali file rusak atau tidak dapat dibuka. Dalam kasus itu penjual memperbaiki file atau mengembalikan dana. Pembeli melapor ke email toko paling lambat 7 hari setelah pembayaran, dengan menyebut nomor pesanan. Isi lengkapnya ada di `/kebijakan#refund`, dan checkout mewajibkan centang setuju.

## Fitur MVP (wajib)

1. Beranda, katalog, dan detail produk dengan preview.
2. Keranjang dan checkout (nama + email), tanpa akun.
3. Pembayaran QRIS lewat Sumopod.
4. Halaman status pesanan dan download bertoken.
5. Email konfirmasi berisi akses produk.
6. Cek pesanan dengan email + nomor pesanan.
7. Halaman privasi, syarat, dan refund.

## User stories

- Sebagai mahasiswa, saya ingin membeli template tanpa membuat akun agar prosesnya cepat.
- Sebagai pembeli, saya ingin melihat preview isi template sebelum membayar agar tidak salah beli.
- Sebagai pembeli, saya ingin membayar dengan QRIS karena itu yang saya pakai sehari-hari.
- Sebagai pembeli, saya ingin langsung menerima link download setelah bayar, dan juga lewat email.
- Sebagai pembeli yang kehilangan email, saya ingin mengecek pesanan dengan email + nomor pesanan agar bisa mengunduh lagi.
- Sebagai pembeli, saya ingin tahu aturan refund sebelum membayar.
- Sebagai pemilik toko, saya ingin akses hanya terbuka setelah pembayaran benar-benar terverifikasi agar tidak ada yang mengunduh gratis.

## Di luar MVP

Akun pengguna, diskon/kupon, bundle, ulasan, dasbor admin, metode bayar selain QRIS.

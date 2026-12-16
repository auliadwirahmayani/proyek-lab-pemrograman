-- Milestone 10: alamat halaman bayar Sumopod (payment_link_url) per pesanan.
--
-- Disimpan supaya halaman status pesanan (M12, desain 6a "Menunggu pembayaran")
-- bisa menampilkan tombol "Bayar dengan QRIS" lagi tanpa membuat transaksi baru.
-- Alamat ini bukan rahasia pembayaran: hanya halaman untuk membayar pesanan itu.
-- Kosong (NULL) bila transaksi belum/gagal dibuat.
ALTER TABLE orders ADD COLUMN payment_url TEXT;

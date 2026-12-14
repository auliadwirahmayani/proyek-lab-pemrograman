-- Milestone 12: catatan email unduhan dan pembatas percobaan.
--
-- 1. Kolom email di orders: kapan email berisi link unduhan terakhir kali
--    berhasil dikirim, berapa kali dicoba, dan galat terakhir. Tujuannya
--    supaya pesanan lunas yang emailnya gagal bisa dilihat dan dikirim ulang
--    (tombol "Kirim Ulang Email" di /pesanan/<nomor>).
ALTER TABLE orders ADD COLUMN email_sent_at TEXT;
ALTER TABLE orders ADD COLUMN email_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN email_error TEXT;

-- 2. Pembatas percobaan (rate limit). Satu baris = satu percobaan.
--    kunci contohnya "cek:<hash IP>" (form /cek-pesanan) atau
--    "kirim:<nomor pesanan>" (tombol kirim ulang email). IP tidak disimpan
--    mentah, hanya SHA-256-nya. Baris lebih tua dari 1 hari dihapus sendiri
--    oleh functions/lib/batas-percobaan.ts.
CREATE TABLE IF NOT EXISTS rate_limits (
  kunci TEXT NOT NULL,
  waktu TEXT NOT NULL                                   -- ISO 8601 UTC
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_kunci ON rate_limits (kunci, waktu);
CREATE INDEX IF NOT EXISTS idx_rate_limits_waktu ON rate_limits (waktu);

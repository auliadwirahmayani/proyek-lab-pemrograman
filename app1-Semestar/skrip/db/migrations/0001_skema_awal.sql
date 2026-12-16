-- Milestone 8: skema awal database Semestar (Cloudflare D1 / SQLite).
--
-- Jalankan dengan:  npm run db:migrate:local   (database di laptop)
--                   npm run db:migrate:remote  (database online)
-- Wrangler mencatat migrasi yang sudah dijalankan di tabel d1_migrations,
-- jadi perintah di atas aman diulang: migrasi yang sudah jalan dilewati.
-- Semua CREATE juga memakai IF NOT EXISTS sebagai pengaman tambahan.
--
-- Waktu disimpan sebagai teks ISO 8601 UTC, misalnya 2026-12-14T09:30:00.000Z.
-- Uang disimpan sebagai bilangan bulat rupiah (tanpa koma), mata uang IDR.

-- Daftar harga resmi yang dipakai server. Diisi dari src/data/products.json
-- dengan npm run db:seed:local / db:seed:remote, jadi harga tetap satu sumber.
CREATE TABLE IF NOT EXISTS products (
  slug       TEXT PRIMARY KEY,                       -- "taskflow"; sama dengan slug di products.json
  name       TEXT NOT NULL,                          -- nama yang tampil, untuk catatan pesanan
  price      INTEGER NOT NULL CHECK (price > 0),     -- harga rupiah; satu-satunya harga yang dipercaya server
  is_active  INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0, 1)), -- 1 = boleh dibeli (siapDijual)
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Satu baris = satu pesanan pembeli (tanpa akun).
CREATE TABLE IF NOT EXISTS orders (
  id             TEXT PRIMARY KEY,                   -- nomor pesanan acak, misalnya SMT-7K3Q9XWD2MPAR8TB4FHN; dikirim ke Sumopod sebagai order_id
  customer_name  TEXT NOT NULL,                      -- nama dari form checkout
  customer_email TEXT NOT NULL,                      -- email huruf kecil; tujuan file dan kunci cek pesanan (M12)
  total_amount   INTEGER NOT NULL CHECK (total_amount > 0), -- total dihitung server dari tabel products
  currency       TEXT NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),
  status         TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'paid', 'failed', 'expired')),
  payment_id     TEXT UNIQUE,                        -- id transaksi Sumopod (M10); UNIQUE agar satu pembayaran tidak dipakai dua pesanan
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at     TEXT NOT NULL,                      -- batas bayar, 24 jam setelah dibuat (batas QRIS Sumopod)
  paid_at        TEXT,                               -- diisi webhook payment.completed (M11)
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders (customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status, expires_at);

-- Isi setiap pesanan. Nama dan harga disalin saat pesanan dibuat, supaya
-- perubahan harga nanti tidak mengubah pesanan lama.
CREATE TABLE IF NOT EXISTS order_items (
  order_id     TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_slug TEXT NOT NULL REFERENCES products (slug),
  product_name TEXT NOT NULL,                        -- salinan nama saat dibeli
  unit_price   INTEGER NOT NULL CHECK (unit_price > 0), -- salinan harga saat dibeli
  PRIMARY KEY (order_id, product_slug)               -- satu template paling banyak satu kali per pesanan
);

-- Akses unduhan (dipakai Milestone 9). Yang disimpan hanya hash token,
-- jadi isi database yang bocor tidak bisa dipakai untuk mengunduh.
CREATE TABLE IF NOT EXISTS downloads (
  id                 TEXT PRIMARY KEY,               -- id acak baris ini
  order_id           TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_slug       TEXT NOT NULL REFERENCES products (slug),
  token_hash         TEXT NOT NULL UNIQUE,           -- SHA-256 dari token di link unduhan
  max_downloads      INTEGER NOT NULL DEFAULT 5 CHECK (max_downloads > 0),
  download_count     INTEGER NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  expires_at         TEXT NOT NULL,                  -- link tidak berlaku setelah waktu ini
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_downloaded_at TEXT,
  UNIQUE (order_id, product_slug)                    -- webhook ganda tidak membuat token kedua
);

-- Catatan setiap webhook pembayaran yang masuk (dipakai Milestone 11),
-- termasuk yang ditolak, supaya ada jejak bila ada masalah.
CREATE TABLE IF NOT EXISTS payment_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id    TEXT UNIQUE,                           -- id unik kiriman webhook (misalnya svix-id); kiriman ulang tidak dicatat dua kali
  order_id    TEXT,                                  -- tanpa REFERENCES: webhook palsu bisa menyebut pesanan yang tidak ada
  payment_id  TEXT,                                  -- id transaksi Sumopod
  event_type  TEXT NOT NULL,                         -- payment.completed, payment.failed, payment.expired, dll.
  amount      INTEGER,                               -- nominal menurut webhook, untuk dicocokkan dengan orders.total_amount
  verified    INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1)), -- 1 = token/signature webhook terbukti asli
  payload     TEXT NOT NULL,                         -- isi mentah webhook (JSON) untuk diperiksa manual
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_payment_events_order ON payment_events (order_id);
CREATE INDEX IF NOT EXISTS idx_payment_events_payment ON payment_events (payment_id);

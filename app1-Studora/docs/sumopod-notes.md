# Catatan Sumopod Managed Payment

Sumber: dokumentasi resmi (docs.sumopod.com, bagian Managed Payment) dan tangkapan layar dashboard milik sendiri (14 Desember 2026). Screenshot tidak disimpan di repo karena menampilkan 4 karakter terakhir API key.

## Terverifikasi

| Hal | Isi |
|---|---|
| Akses | Menu Managed Payment ada di akun; banner "Sandbox Mode. This data isn't real." tampil; API key bernama "Studora" sudah dibuat. |
| Tab dashboard | Quick Start, Payments, Withdrawals, Webhooks, Settings. |
| Autentikasi | Header `X-Api-Key`. |
| Endpoint sandbox | `POST https://api-pay-sandbox.sumopod.com/api/v1/payments` |
| Body | `order_id`, `amount`, `currency` ("IDR"), `payment_method_type_code`, opsional `expires_in_hours`, `success_return_url`, `cancel_return_url`. |
| Masa berlaku | `expires_in_hours` opsional; default 24 jam; maksimum 24 jam. |
| Redirect | `success_return_url` dan `cancel_return_url` per pembayaran menimpa pengaturan project. |
| Respons | Disebut `payment_link_url` atau `payment_code`; struktur lengkap tidak dituliskan. |
| Webhook | `payment.completed`, `payment.failed`, `payment.expired`; balas 2xx dalam 10 detik; bisa dikirim ulang dari tab Webhooks. |
| Verifikasi webhook | `svix-id` / `svix-timestamp` / `svix-signature` (secret `whsec_...`) ATAU `X-Webhook-Token` (`whtok_...`). |
| Payload completed | `payment_id`, `order_id`, `amount`, `fee`, `net_amount`, `status`, `paid_at`, `settled_at`. |
| Penarikan | Biaya Rp 2.500 per penarikan; batas contoh Rp 12.500 sampai Rp 10.000.000. |

### Metode pembayaran (dari dashboard)

| Metode | Kode | Dana masuk | Biaya |
|---|---|---|---|
| QRIS | `QRIS` | 2 hari | 0,7% + Rp 300 |
| QRIS Instant | `QRIS_INSTANT` | 0 hari | 1,5% + Rp 300 |

Koreksi dari roadmap awal yang menulis "QRIS saja".

### Verifikasi Live (KYC)

- Tombol "Register for Live Access" membuka halaman KYC Verification dengan 7 langkah: tipe KYC, identitas, bisnis, alamat, rekening bank, verifikasi wajah, tinjau dan kirim.
- **Individual diizinkan** ("You sell as a person or an unregistered business"). Kebutuhan: foto KTP, rekening atas nama sendiri, link website/toko, selfie (verifikasi wajah dan KTP lewat Didit).
- Company butuh KTP penanggung jawab, NPWP, NIB, akta, SK Kemenkum, foto geotag, rekening atas nama perusahaan. Tidak kita pakai.
- Review biasanya 1 sampai 3 hari kerja. Progres tersimpan, boleh berhenti dan lanjut.
- **Konsekuensi:** butuh link website, jadi pendaftaran Live baru masuk akal setelah URL pages.dev tersedia (Milestone 4). Karena review beberapa hari, daftar segera setelah situs contoh online.

## Hasil percobaan sandbox (Milestone 10, 14 Desember 2026)

Dicoba dengan `npm run bayar:coba-sandbox` (`pembayaran/coba-sandbox.mjs`), API key sandbox dari `.dev.vars`.

**Kiriman:** `{"order_id": "UJI-M10-07C8B13BFDF7", "amount": 15000, "currency": "IDR", "payment_method_type_code": "QRIS", "expires_in_hours": 24}`

**Jawaban sukses: HTTP `201 Created`**, `Content-Type: application/json`:

| Kolom | Contoh nilai | Arti |
|---|---|---|
| `payment_id` | `003a89d2-b530-47d3-859a-a5b28b8454bf` (UUID) | Nomor transaksi Sumopod. Disimpan di `orders.payment_id`. |
| `order_id` | `UJI-M10-07C8B13BFDF7` | Sama persis dengan yang dikirim. |
| `amount` | `15000` | Nominal yang dibayar pembeli. |
| `fee` | `405` | 0,7% × 15.000 = 105, ditambah Rp 300. Cocok dengan tabel biaya. |
| `net_amount` | `14595` | Yang diterima toko (biaya dipotong dari penerimaan). |
| `currency` | `IDR` | |
| `payment_link_url` | `https://pay-sandbox.sumopod.com/pay/<payment_id>` | Halaman bayar milik Sumopod. **Ada**, jadi pembeli cukup diarahkan ke sini; QR tidak perlu digambar sendiri. |
| `payment_code` | 64 huruf heksadesimal | Isi QR (lihat `payment_code_type`). Di sandbox bentuknya bukan string QRIS asli (QRIS asli diawali `000201`). Tidak dipakai. |
| `payment_code_type` | `QR_TEXT` | |
| `payment_channel_used` | `QRIS` | |
| `status` | `pending` | Status awal transaksi. |
| `expires_at` | `2026-12-15T13:06:10.084303426Z` | 24 jam setelah dibuat, sesuai `expires_in_hours`. Pecahan detiknya 9 digit. |
| `created_at` | `null` | Kosong di jawaban ini. Jangan diandalkan. |

Header jawaban juga memuat batas permintaan: `ratelimit-limit: 120` dan `x-ratelimit-limit-minute: 120` (120 permintaan per menit).

**Jawaban galat (HTTP 401):**

- Tanpa header `X-Api-Key`: `{"message": "No API key found in request", "request_id": "..."}`
- Kunci salah: `{"message": "Unauthorized", "request_id": "..."}`

Bentuk galat yang terlihat: `message` dan `request_id`. Galat lain (nominal salah, `order_id` dobel) belum dicoba.

**Alamat kembali harus https (HTTP 400):** saat `success_return_url` berisi `http://127.0.0.1:8790/pesanan/...`, Sumopod membalas `{"error": "Invalid request body", "code": "INVALID_REQUEST", "details": "Key: 'MerchantCreatePaymentRequest.SuccessReturnURL' Error:Field validation for 'SuccessReturnURL' failed on the 'redirecturl' tag"}`. Perhatikan bentuk galat ini berbeda dari galat 401 (`error`, `code`, `details`, bukan `message`). Karena itu `functions/lib/payments/sumopod.ts` mengganti alamat kembali yang bukan https dengan `ALAMAT_SITUS` (situs online) saat diuji dari laptop.

**Dashboard Sumopod (tab Payments), dicek pemilik 14 Desember 2026:** tiga transaksi muncul dengan Order ID dan nominal yang sama persis dengan yang dikirim: `UJI-M10-07C8B13BFDF7` (15.000, dari skrip percobaan), `SMT-MAJNVCDKD5N55BHXSVVH` dan `SMT-Z7Z3QMYNDC5QMB5R3NGF` (30.000, dari pesanan nyata lewat `POST /api/orders`). Ketiganya berstatus Pending, metode `qris`. Kolom Fee dan Net di dashboard tertulis `-0` dan `0` selama Pending, padahal jawaban API langsung memberi `fee` 405 dan `net_amount` 14.595; tampaknya dashboard baru mengisi biaya setelah lunas (belum dipastikan).

**Halaman bayar sandbox** (`payment_link_url`, dibuka di browser): pita merah "You are in Test Mode and any transactions made are simulated and not real" dengan tautan "Click here to simulate your payment"; nama merchant **"Studora"** (nama project di dashboard Sumopod, belum diganti ke Semestar); nominal "IDR 30.000"; kode QR "One-Time Use"; Reference = `order_id` kita; tombol "I have already paid"; hitung mundur 24 jam. Tidak terlihat tombol batal, jadi kapan `cancel_return_url` dipakai belum diketahui. Simulasi bayar belum diklik (dipakai di Milestone 11, setelah webhook ada).

## Belum jelas (jangan diasumsikan)

1. ~~Skema respons lengkap~~ (sudah terlihat, lihat "Hasil percobaan sandbox"). Masih belum jelas: daftar kode error lengkap, nilai `status` selain `pending`, dan apa yang terjadi bila `order_id` yang sama dikirim dua kali.
2. Endpoint untuk menanyakan status pembayaran. Selama belum ada, webhook adalah satu-satunya sumber status.
3. Batas nominal minimum/maksimum QRIS.
4. Apakah webhook dikirim ulang otomatis bila gagal, dan berapa kali.
5. Apakah verifikasi Live akan disetujui untuk kasus kita (individu, produk digital). Baru diketahui setelah kirim.
6. Isi halaman "Cloud Payment" di sidebar Sumopod (belum dibaca).
7. Opsi "Charge fee to customer": cara kerjanya di sandbox belum dicoba.

## Tindak lanjut

- Milestone 8 sampai 9: uji pembayaran di sandbox dan catat respons nyata ke file ini.
- Simpan API key hanya di `.dev.vars` (lokal) dan secret Cloudflare. Jangan di repo, chat, atau screenshot.

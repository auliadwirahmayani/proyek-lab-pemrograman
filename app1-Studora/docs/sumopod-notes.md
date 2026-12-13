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

## Belum jelas (jangan diasumsikan)

1. Skema respons lengkap, daftar kode error, dan nilai `status` yang mungkin.
2. Endpoint untuk menanyakan status pembayaran. Selama belum ada, webhook adalah satu-satunya sumber status.
3. Batas nominal minimum/maksimum QRIS.
4. Apakah webhook dikirim ulang otomatis bila gagal, dan berapa kali.
5. Apakah verifikasi Live akan disetujui untuk kasus kita (individu, produk digital). Baru diketahui setelah kirim.
6. Isi halaman "Cloud Payment" di sidebar Sumopod (belum dibaca).
7. Opsi "Charge fee to customer": cara kerjanya di sandbox belum dicoba.

## Tindak lanjut

- Milestone 8 sampai 9: uji pembayaran di sandbox dan catat respons nyata ke file ini.
- Simpan API key hanya di `.dev.vars` (lokal) dan secret Cloudflare. Jangan di repo, chat, atau screenshot.

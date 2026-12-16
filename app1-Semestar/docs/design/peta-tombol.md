# Peta Tombol dan Halaman Semestar

Dibuat untuk Milestone 3. Syarat selesainya: **setiap tombol punya halaman tujuan atau aksi yang jelas.** Desain halamannya ada di `STUDORA.pen`, halaman *Milestone 3 · Wireframe & UI*. Gambar ekspornya ada di folder ini (lihat `README.md`).

Cara membaca tabel:
- **Tujuan** berupa alamat (`/checkout`) berarti tombol itu membuka halaman lain.
- **Aksi** berarti tombol itu melakukan sesuatu di halaman yang sama, misalnya menghapus barang.
- Alamat bertanda `[nomor]` atau `[token]` diisi otomatis oleh sistem.

## Daftar halaman

| No | Halaman | Alamat | Satu `<h1>` |
|---|---|---|---|
| 1 | Beranda | `/` | Kuliah lebih teratur, mulai dari satu template. |
| 2 | Katalog | `/template` | Template Semestar |
| 3 | Detail produk | `/template/[slug]` (`taskflow`, `gradeflow`, `moneyflow`) | Nama template, misalnya TaskFlow |
| 4 | Keranjang | `/keranjang` | Keranjang |
| 5 | Checkout | `/checkout` | Checkout |
| 6 | Status pesanan (bayar) | `/pesanan/[nomor]` | Berubah sesuai status (lihat bagian 6) |
| 7 | Unduh file | `/unduh/[token]` | File template kamu |
| 8 | Cek pesanan | `/cek-pesanan` | Cek Pesanan |
| 9 | Kebijakan | `/kebijakan` | Kebijakan Semestar |

## 0. Bagian yang ada di semua halaman

### Header

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Logo Semestar | `/` |
| Template | `/template` |
| Cara Beli | `/#cara-beli` (bagian Cara Beli di beranda) |
| Cek Pesanan | `/cek-pesanan` |
| Keranjang (ikon tas + jumlah barang) | `/keranjang` |
| Ikon keranjang (HP saja, 44 px) | `/keranjang` |
| Menu (HP saja, ikon garis tiga, 44 px) | Aksi: membuka panel menu berisi Template, Cara Beli, Cek Pesanan, Keranjang (desain: `UI HP · Panel Menu terbuka`) |
| Tutup ✕ (di panel menu HP) | Aksi: menutup panel menu. Memilih salah satu menu juga menutup panel. |

### Footer

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Kebijakan Privasi | `/kebijakan#privasi` |
| Syarat Pembelian | `/kebijakan#syarat` |
| Kebijakan Refund | `/kebijakan#refund` |
| Cek Pesanan | `/cek-pesanan` |
| Hubungi Kami | Aksi: membuka aplikasi email (`mailto:`) ke email toko (`src/data/toko.ts`, Milestone 13). |

## 1. Beranda `/`

| Tombol / tautan | Tujuan / aksi |
|---|---|
Urutan bagian: Hero → **Pilih template** (jejeran 3 template, langsung terlihat saat menggulir) → Cara beli → Sudah pernah beli? → Footer. Tidak ada bagian "Segera hadir".

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Lihat Template (tombol utama, kuning) | `#template` (gulir ke Pilih template) |
| Cara Beli (tombol kedua) | `#cara-beli` (gulir ke bagian Cara Beli) |
| Kartu TaskFlow / GradeFlow / MoneyFlow (seluruh kartu) | `/template/taskflow`, `/template/gradeflow`, `/template/moneyflow` |
| Lihat Detail (di tiap kartu) | Halaman detail template itu |
| Cek Pesanan (bagian "Sudah pernah beli?") | `/cek-pesanan` |

## 2. Katalog `/template`

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Kartu TaskFlow / GradeFlow / MoneyFlow (seluruh kartu) | `/template/[slug]` template itu |
| Lihat Detail (di tiap kartu) | `/template/[slug]` template itu |

Tiga template tampil berjejer. StudyFlow dan Student Bundle tidak ditampilkan sama sekali sampai siap dijual.

## 3. Detail produk `/template/[slug]`

Satu rancangan dipakai untuk ketiga template. Contoh di desain: TaskFlow.

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Gambar kecil pratinjau | Aksi: mengganti gambar besar. *(Milestone 13)* Berupa tombol bernama lembar (misalnya "Cara Pakai", "Tugas"), gambar besar = foto lembar asli dari Excel, dan yang tampil pertama adalah lembar sampul. Di bawahnya bagian "Isi template" berisi daftar lembar dan gunanya. |
| *(Milestone 6)* Produk dengan `siapDijual: false` di `products.json` | Tidak ada tombol beli. Tampil badge dan kotak "Segera hadir" dengan tombol Lihat Template Lain (`/template`). Sejak Milestone 7 ketiga template `siapDijual: true`, jadi tombol di bawah ini yang tampil. |
| Beli Sekarang (tombol utama) | Aksi: memasukkan template ini ke keranjang, lalu membuka `/checkout` |
| Masukkan Keranjang (tombol kedua) | Aksi: memasukkan template ini ke keranjang, lalu membuka `/keranjang` |
| Kebijakan Refund | `/kebijakan#refund` |
| Template (jejak halaman "Template › TaskFlow" di atas judul) | `/template` |

## 4. Keranjang `/keranjang`

Bisa berisi lebih dari satu template (contoh di desain: TaskFlow + GradeFlow). Produk digital, jadi jumlahnya selalu 1 per template (tidak ada tombol tambah/kurang).

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Nama produk | `/template/[slug]` template itu |
| Hapus | Aksi: mengeluarkan produk dari keranjang |
| Lanjut ke Checkout (tombol utama) | `/checkout` |
| Lihat Template Lain | `/template` |
| **Keadaan kosong:** Lihat Template | `/template` |

## 5. Checkout `/checkout`

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Kolom Nama, Email | Isian. Pesan galat muncul di bawah kolom bila kosong atau salah format. |
| Kotak centang "Saya sudah membaca Kebijakan Refund" | Aksi: wajib dicentang sebelum bayar |
| Tautan "Kebijakan Refund" | `/kebijakan#refund` (tab baru, supaya isian tidak hilang) |
| Bayar dengan QRIS (tombol utama) | Aksi: membuat pesanan, lalu membuka halaman bayar QRIS milik Sumopod (`payment_link_url`). Setelah bayar, Sumopod mengembalikan pembeli ke `/pesanan/[nomor]`. |
| Ubah Keranjang | `/keranjang` |

Tombol "Bayar dengan QRIS" nonaktif (abu-abu, tanpa bayangan) selama nama, email, centang refund, atau pemeriksaan Turnstile belum lengkap.

*(Milestone 8)* Kalau isian sudah benar, tombol "Bayar dengan QRIS" (tulisannya berubah jadi "Memproses…" selama menunggu) mengirim isian ke `POST /api/orders`. Server mencatat pesanan `pending`, lalu halaman menampilkan kotak "Pesanan tercatat" berisi nomor pesanan dan total dari server, dengan penjelasan bahwa pembayaran QRIS belum dibuka dan tidak ada yang ditagih. Isi keranjang tidak dihapus. Galat dari server tampil di bawah kolom yang salah, atau di bawah tombol untuk galat umum (misalnya template tidak dijual atau internet putus). Kalau keranjang kosong, halaman checkout menampilkan "Keranjang masih kosong" dengan tombol Lihat Template (`/template`).

*(Milestone 10)* Server sekaligus membuat transaksi QRIS di Sumopod (sandbox) dan membalas alamat halaman bayar (`payment_link_url`). Halaman langsung pindah ke halaman bayar Sumopod; tombol tetap terkunci ("Membuka halaman bayar…") supaya tidak ada pesanan kedua. Kotak "Pesanan tercatat" berisi nomor, total, dan tombol **Buka Halaman Bayar** sebagai cadangan bila perpindahan tertahan. Kalau transaksi gagal dibuat, muncul "Halaman bayar QRIS gagal dibuka. Belum ada yang ditagih…" di bawah tombol. Isi keranjang tidak dihapus.

## 6. Status pesanan `/pesanan/[nomor]`

*(Milestone 10, versi sederhana)* Sumopod mengembalikan pembeli ke sini setelah bayar (`success_return_url`) atau batal (`cancel_return_url` = `/pesanan/[nomor]?batal=1`). Halaman masih statis dan tidak bertanya ke server, karena kembali ke alamat ini tidak membuktikan pembayaran. Isinya: `<h1>` "Pesanan kamu tercatat" (atau "Pembayaran belum selesai" bila `?batal=1`, atau "Nomor pesanan tidak dikenali" bila nomornya salah), nomor pesanan dengan tombol **Salin Nomor**, kotak "Status otomatis sedang dibuat", lalu **Kembali ke Checkout** (`/checkout`, hanya saat batal), **Lihat Template** (`/template`), dan **Kembali ke Beranda** (`/`). Empat tampilan di bawah ini (6a–6d) dibuat di Milestone 12 setelah webhook Milestone 11 ada.

*(Milestone 12)* Status diambil dari `GET /api/orders/status`. Beda dari desain: 6a memperbarui status otomatis setiap 5 detik (paling lama 2 menit); 6b tidak punya tombol "Unduh File" karena link hanya dikirim lewat email (`keputusan-teknis.md` poin 10), diganti kotak "File dikirim ke email kamu" berisi email yang disamarkan dan tombol **Kirim Ulang Email**; 6c dan 6d belum punya "Hubungi Kami" karena email toko belum ada, dan checkout tidak mengisi ulang nama/email (isi keranjang tetap tersimpan di browser).

Satu alamat, empat tampilan. Status selalu ditulis dengan kata, bukan hanya warna (lihat `design-system.md` bagian 2).

### 6a. Menunggu bayar (pending)

`<h1>`: "Menunggu pembayaran"

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Bayar dengan QRIS (tombol utama) | Halaman bayar QRIS Sumopod (`payment_link_url`) |
| Salin nomor pesanan | Aksi: menyalin nomor pesanan |
| Perbarui Status | Aksi: memuat ulang halaman ini untuk melihat status terbaru |

Batas waktu bayar ditulis jelas: 24 jam setelah pesanan dibuat (sesuai `sumopod-notes.md`).

### 6b. Lunas (paid)

`<h1>`: "Pembayaran berhasil"

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Unduh File (tombol utama) | `/unduh/[token]` |
| Salin nomor pesanan | Aksi: menyalin nomor pesanan |
| Kembali ke Beranda | `/` |

### 6c. Gagal (failed)

`<h1>`: "Pembayaran gagal"

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Coba Bayar Lagi (tombol utama) | `/checkout` (nama dan email terisi lagi dari pesanan ini) |
| Hubungi Kami | Aksi: `mailto:` email toko, subjek berisi nomor pesanan. *(Milestone 13)* Juga muncul di tampilan lunas bila link tidak bisa dikirim ulang lagi. |

### 6d. Kedaluwarsa (expired)

`<h1>`: "Waktu bayar habis"

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Pesan Lagi (tombol utama) | `/checkout` (nama dan email terisi lagi) |
| Lihat Template | `/template` |

## 7. Unduh file `/unduh/[token]`

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Unduh [nama template] (.xlsx) (satu tombol per template yang dibeli) | Aksi: mengunduh file itu dari penyimpanan privat lewat token |
| Cara membuka di Google Sheets | `#google-sheets` (gulir ke langkah singkat di halaman yang sama) |
| Cek Pesanan | `/cek-pesanan` |

**Keadaan tautan tidak berlaku** (token salah atau pesanan belum lunas): `<h1>` "Tautan unduhan tidak berlaku", tombol "Cek Pesanan" → `/cek-pesanan`.

*(Milestone 9)* Satu tautan = satu template (setiap template di pesanan punya token sendiri), jadi halaman menampilkan satu kartu file, beda dari desain yang memuat beberapa kartu. Kartu juga menulis sisa jatah dan masa berlaku ("sisa 4 dari 5 unduhan · berlaku sampai …"). Tombol "Unduh [nama template]" memeriksa tautan dulu, lalu mengunduh dari `/api/download?token=...`. Keadaan tambahan, semuanya dengan tombol "Cek Pesanan" → `/cek-pesanan`: "Masa berlaku tautan sudah habis" (lewat 7 hari), "Batas unduhan sudah tercapai" (sudah 5 kali), dan "File belum bisa diambil" (gangguan server atau internet; ada tombol tambahan "Coba Lagi" yang memeriksa ulang).

## 8. Cek pesanan `/cek-pesanan`

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Kolom Email, Nomor pesanan | Isian |
| Cek Pesanan (tombol utama) | Aksi: mencari pesanan. Jika cocok, membuka `/pesanan/[nomor]`. Jika tidak, pesan galat di halaman yang sama. |

Pesan galat: "Pesanan tidak ditemukan. Periksa lagi email dan nomor pesanan di email konfirmasi kamu."

*(Milestone 12)* Ditambah pemeriksaan Turnstile di bawah kolom, dan batas 10 percobaan per 15 menit per IP ("Terlalu banyak percobaan…").

## 9. Kebijakan `/kebijakan`

| Tombol / tautan | Tujuan / aksi |
|---|---|
| Privasi / Syarat Pembelian / Refund (daftar isi samping, desktop; pilihan di atas, HP) | `#privasi`, `#syarat`, `#refund` |
| Hubungi Kami | Aksi: `mailto:` email toko |

*(Milestone 13)* Isi ketiga bagian sudah ditulis dan aturan refund sudah disetujui pemilik (lapor paling lambat 7 hari), jadi tanda "Draf" dihapus. Daftar isi tetap di atas untuk semua lebar layar. Tombol "Hubungi Kami" ada di kotak "Ada pertanyaan?" di bawah halaman.

## Hal yang belum pasti

- ~~**Halaman bayar QRIS:**~~ Sudah dipastikan di Milestone 10: jawaban Sumopod memuat `payment_link_url`, jadi dipakai halaman bayar milik Sumopod dan QR tidak perlu digambar sendiri.
- ~~**Email toko**~~ Sudah ada (Milestone 13): Gmail yang sama dengan pengirim email pesanan.
- ~~**Isi template**~~ Sudah ada (Milestone 13): foto lembar asli dan daftar lembar di `products.json`.
- ~~**Harga GradeFlow dan MoneyFlow**~~ Ditetapkan pemilik (Milestone 13): Rp 15.000, sama dengan TaskFlow.

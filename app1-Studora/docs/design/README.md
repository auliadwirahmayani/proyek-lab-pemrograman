# Desain Halaman Semestar (Milestone 3)

Sumber desain: file pen.dev `STUDORA.pen`, halaman **Milestone 3 · Wireframe & UI** (di luar repo). Gambar di folder ini adalah hasil ekspornya. Tujuan setiap tombol ada di `peta-tombol.md`.

| Folder | Isi | Ukuran |
|---|---|---|
| `wireframe/` | Rancangan kasar abu-abu. Teks biru "→" menunjukkan tujuan tombol. | Lebar 1440 px |
| `desktop/` | Desain akhir gaya Pop Blok untuk layar komputer. | Lebar 1440 px |
| `hp/` | Desain akhir untuk HP. | Lebar 375 px, diekspor 2x (750 px) |

## Daftar layar

Nama file sama di ketiga folder (kecuali `00-panel-menu.png`, hanya ada di `hp/`).

| File | Halaman | Alamat |
|---|---|---|
| `00-panel-menu.png` | Panel menu HP saat tombol ☰ ditekan | (di atas halaman mana pun) |
| `01-beranda.png` | Beranda | `/` |
| `02-katalog.png` | Katalog | `/template` |
| `03-detail-produk.png` | Detail produk (contoh TaskFlow) | `/template/[slug]` |
| `04-keranjang.png` | Keranjang berisi 2 template | `/keranjang` |
| `04b-keranjang-kosong.png` | Keranjang kosong | `/keranjang` |
| `05-checkout.png` | Checkout, dengan contoh pesan galat email | `/checkout` |
| `06a-status-menunggu-bayar.png` | Status pending | `/pesanan/[nomor]` |
| `06b-status-lunas.png` | Status paid | `/pesanan/[nomor]` |
| `06c-status-gagal.png` | Status failed | `/pesanan/[nomor]` |
| `06d-status-kedaluwarsa.png` | Status expired | `/pesanan/[nomor]` |
| `07-unduh.png` | Unduh file | `/unduh/[token]` |
| `07b-unduh-tautan-tidak-berlaku.png` | Tautan unduhan salah atau belum lunas | `/unduh/[token]` |
| `08-cek-pesanan.png` | Cek pesanan, dengan contoh pesan galat | `/cek-pesanan` |
| `09-kebijakan.png` | Privasi, syarat, refund (refund masih draf) | `/kebijakan` |

## Catatan

- **Gambar diam.** Di desktop, Tara menggelinding dan titik halftone bergerak. Gambar ekspor menampilkan keadaan dijeda. Gerak aslinya bisa dicoba di pratinjau web (`preview/beranda.html`, di sebelah file `STUDORA.pen`, di luar repo).
- **Data contoh.** Nama, email, nomor `STD-XXXXXX`, dan tanggal di desain hanyalah contoh tampilan, bukan data asli.
- **Tempat gambar produk.** Kotak "Tangkapan layar … menyusul" sudah diganti foto lembar asli di website (Milestone 13). Gambar desain tidak diubah.
- **Nama merek.** Desain ini dibuat di Milestone 3 dengan nama STUDORA dan maskot Dora. Di Milestone 4 merek berganti nama menjadi Semestar dan maskotnya Tara, lalu semua gambar di folder ini diekspor ulang dengan logo Semestar (SEME + STAR). Tata letak halaman tidak berubah, hanya logo dan nama.
- **Harga.** GradeFlow dan MoneyFlow sementara Rp 15.000 sampai pemilik menetapkan harga.

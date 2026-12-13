# Design System Studora

Kesan visual: **bersih dan minimalis**. Banyak ruang putih, satu warna aksen hijau, tanpa dekorasi yang tidak punya fungsi. Nada tulisan: **netral sopan (Anda)**. Tagline: "Organize Your College Life."

## 1. Logo

File di `public/brand/`:

| File | Fungsi |
|---|---|
| `logo-mark.svg` | Ikon "S" putih di kotak hijau. Dipakai untuk avatar dan header sempit. |
| `logo-full.svg` | Ikon + tulisan "Studora". Dipakai di header situs. |
| `logo-mark-white.svg` | Versi terbalik (kotak putih, "S" hijau) untuk latar gelap. |
| `favicon.svg` | Salinan `logo-mark.svg` untuk ikon tab browser. |

Aturan: ruang kosong di sekeliling logo minimal setengah lebar ikon; ukuran minimum ikon 16 px, header 32 px; jangan diputar, diregangkan, atau diganti warna. Tulisan di `logo-full.svg` memakai font Plus Jakarta Sans; jika font tidak terpasang, browser memakai cadangan. Untuk materi cetak/ekspor, ubah teks menjadi path.

Hasil uji: ikon diperiksa pada 96, 32, 24, dan 16 px, bentuk "S" tetap terbaca (lihat AI-Log).

## 2. Warna

| Token | Hex | Fungsi |
|---|---|---|
| `--color-ink` | `#14201B` | Teks utama |
| `--color-muted` | `#4A5A53` | Teks kedua, keterangan |
| `--color-bg` | `#FFFFFF` | Latar halaman |
| `--color-surface` | `#F6F8F7` | Latar kartu, bagian berselang |
| `--color-tint` | `#E3F2EC` | Latar sorotan lembut |
| `--color-border` | `#D9E1DD` | Garis pembatas dekoratif |
| `--color-border-strong` | `#8FA39A` | Garis kolom input (lihat catatan di bawah) |
| `--color-primary` | `#0B6B52` | Tombol utama, tautan, logo |
| `--color-primary-dark` | `#084F3D` | Hover/tekan tombol utama |
| `--color-on-primary` | `#FFFFFF` | Teks di atas primary |
| `--color-error` | `#B42318` | Pesan galat |

Catatan: `border-strong` hanya 2,67:1 terhadap putih, di bawah 3:1 untuk batas komponen. Pakai `--color-muted` (7,3:1) untuk garis kolom input agar lolos; `border-strong` hanya untuk garis dekoratif.

Warna status pesanan (teks di atas latar):

| Status | Teks | Latar |
|---|---|---|
| pending (menunggu) | `#7A4A00` | `#FFF3D6` |
| paid (lunas) | `#0B5D3F` | `#DDF3E8` |
| failed (gagal) | `#9B1C1C` | `#FDE4E4` |
| expired (kedaluwarsa) | `#4A5A53` | `#E8ECEA` |

Status juga selalu ditulis dengan kata, bukan hanya warna.

### Hasil cek kontras (rasio WCAG, minimal 4,5:1 untuk teks)

| Teks | Latar | Rasio |
|---|---|---|
| ink | bg | 16,77 |
| ink | surface | 15,72 |
| ink | tint | 14,52 |
| muted | bg | 7,30 |
| muted | surface | 6,84 |
| muted | tint | 6,32 |
| primary (tautan) | bg | 6,48 |
| primary | surface | 6,08 |
| primary | tint | 5,61 |
| on-primary (putih) | primary | 6,48 |
| on-primary (putih) | primary-dark | 9,56 |
| error | bg | 6,57 |
| status pending / paid / failed / expired | latarnya | 6,78 / 6,81 / 6,75 / 6,12 |

Larangan: teks `ink` atau `muted` di atas `primary` (2,59 dan 1,13, tidak terbaca). Di atas `primary` selalu pakai `on-primary`.

## 3. Tipografi

- Judul: **Plus Jakarta Sans**, bobot 700 (cadangan: Inter, system-ui, sans-serif).
- Isi: **Inter**, bobot 400 dan 600 (cadangan: system-ui, sans-serif).
- Keduanya gratis (Google Fonts, lisensi OFL). Dimuat saat Milestone 4; gunakan `font-display: swap`.

| Token | Ukuran / tinggi baris | Pemakaian |
|---|---|---|
| `--text-xs` | 12 / 16 px | Keterangan kecil |
| `--text-sm` | 14 / 20 px | Teks sekunder, label |
| `--text-base` | 16 / 24 px | Isi halaman (minimal) |
| `--text-lg` | 18 / 28 px | Pengantar |
| `--text-xl` | 20 / 28 px | Sub judul |
| `--text-2xl` | 24 / 32 px | Judul bagian |
| `--text-3xl` | 30 / 36 px | Judul halaman |
| `--text-4xl` | 40 / 44 px | Judul beranda (desktop) |

## 4. Spasi (kelipatan 4 px)

`--space-1` 4, `--space-2` 8, `--space-3` 12, `--space-4` 16, `--space-6` 24, `--space-8` 32, `--space-12` 48, `--space-16` 64 (px). Ini sama dengan skala bawaan Tailwind (1, 2, 3, 4, 6, 8, 12, 16).

## 5. Bentuk

| Token | Nilai | Pemakaian |
|---|---|---|
| `--radius-sm` | 6 px | Badge, input kecil |
| `--radius-md` | 10 px | Tombol, input |
| `--radius-lg` | 16 px | Kartu, panel |
| `--radius-full` | 9999 px | Pil status |

Bayangan: hampir tidak dipakai. Kartu memakai garis `--color-border` 1 px, bukan bayangan tebal. Satu bayangan tipis boleh untuk menu yang melayang: `0 4px 12px rgba(20,32,27,0.08)`.

## 6. Nada tulisan

- Sebut pembaca dengan "Anda". Kalimat pendek, langsung, tanpa seruan berlebihan.
- Tombol berupa kata kerja jelas: "Beli sekarang", "Cek pesanan", "Unduh template".
- Tanpa klaim yang belum terbukti (contoh dilarang: "terlaris", "dipercaya ribuan mahasiswa").
- Contoh: "Kelola tugas kuliah Anda dalam satu spreadsheet." Pesan galat: "Email belum diisi. Mohon lengkapi untuk melanjutkan."

## 7. Kode token (siap salin)

CSS (untuk Milestone 4, dapat dipetakan ke Tailwind v4 `@theme`):

```css
:root {
  --color-ink: #14201B;
  --color-muted: #4A5A53;
  --color-bg: #FFFFFF;
  --color-surface: #F6F8F7;
  --color-tint: #E3F2EC;
  --color-border: #D9E1DD;
  --color-border-strong: #8FA39A;
  --color-primary: #0B6B52;
  --color-primary-dark: #084F3D;
  --color-on-primary: #FFFFFF;
  --color-error: #B42318;

  --font-heading: "Plus Jakarta Sans", Inter, system-ui, sans-serif;
  --font-body: Inter, system-ui, sans-serif;

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-full: 9999px;
}
```

## 8. Komponen dasar (aturan awal)

- Tombol utama: latar `primary`, teks `on-primary`, radius `md`, tinggi minimal 44 px; hover `primary-dark`.
- Tombol kedua: latar putih, garis `primary`, teks `primary`.
- Fokus keyboard: garis luar 2 px `primary` dengan jarak 2 px, tidak boleh dihapus.
- Tidak ada tombol dekoratif; setiap tombol punya tujuan (diwajibkan Milestone 3).

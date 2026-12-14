# Design System Semestar

Arah visual: **Pop Blok**. Warnanya biru kobalt dan kuning, dengan garis hitam tegas dan bayangan keras tanpa blur. Maskotnya Tara, bintang kuning berkacamata. Tagline: "Organize Your College Life."

Sumber desain ada di file pen.dev `STUDORA.pen`, halaman *Eksplorasi Desain*:

- `Papan 5 Arah Desain Biru-Kuning`: kelima arah yang dibandingkan.
- `Logo Semestar · Pop Blok`: tiga cara menonjolkan STAR; pemilik memilih alternatif B.
- `Logo Final · Pop Blok`: logo lama STUDORA (arsip, sebelum ganti nama di Milestone 4).
- `Design System · Pop Blok`: lembar token di dokumen ini.
- `Aset Ekspor Logo Semestar`: sumber file di `public/brand/`. (`Aset Ekspor Logo` yang lama adalah arsip STUDORA.)

Token juga tersimpan sebagai variabel di file `.pen` itu.

## 1. Logo dan maskot

File di `public/brand/` (diekspor dari pen.dev; tulisan sudah berupa path, jadi tidak bergantung font):

| File | Isi | Dipakai untuk |
|---|---|---|
| `logo-horizontal.svg` | Tara + SEME**STAR** + tagline. SEME hitam, STAR kobalt | **Logo utama**: header website, nota, email |
| `logo-horizontal-putih.svg` | Sama, SEME putih, STAR kuning | Di atas latar kobalt atau gelap |
| `logo-stacked.svg` | Tara di atas, SEME**STAR** dan tagline di bawah | **Versi media sosial**: foto profil, stiker, sampul |
| `logo-stacked-putih.svg` | Sama, SEME putih, STAR kuning | Media sosial dengan latar kobalt |
| `logo-mark.svg` | Tara saja | Avatar, ikon aplikasi, ukuran kecil |
| `favicon.svg` | Tara di kotak kobalt bersudut bulat | Ikon tab browser |

**Wordmark:** nama Semestar = semester + star. Supaya tidak dikira salah ketik "semester", bagian STAR diberi warna merek: kobalt `#1E3FC7` di latar terang, kuning `#FFCD1C` di latar kobalt atau gelap. Huruf Bricolage Grotesque 800, huruf kapital semua.

**Maskot Tara** (nama dari semesTAR; dulu bernama Dora dari stuDORA, diganti saat merek berganti nama di Milestone 4): bintang kuning `#FFCD1C` yang gemuk dan bersudut bulat. Ia punya garis luar hitam tebal, bayangan keras ke kanan-bawah, kacamata bulat, mata kecil, pipi merah muda tipis, dan senyum kecil.

**Aturan logo:**
- Ruang kosong di sekeliling logo minimal setengah lebar Tara.
- Jangan diputar, diregangkan, atau diganti warna. Pengecualian: versi `-putih` untuk latar gelap.
- Di latar kuning, pakai versi teks hitam (STAR tetap kobalt). Garis hitam Tara sudah memisahkannya dari latar.
- Jangan pisahkan SEME dan STAR dengan spasi, dan jangan ubah warna STAR jadi sama dengan SEME.
- Ukuran minimum: logo horizontal setinggi 32 px, ikon 16 px.
- Di header website, tagline ditulis kecil di bawah wordmark. Jangan pakai pil/eyebrow di atas judul hero.

**Hasil uji ukuran:**
- Di 32 px, kacamata dan mata Tara masih terlihat, dan tulisan SEMESTAR masih terbaca.
- Di 16 px, mata sengaja dihilangkan. Yang tersisa bintang, garis luar, dan kacamata, supaya tidak jadi titik buram.

## 2. Warna

| Token | Hex | Fungsi | Kontras teks |
|---|---|---|---|
| `--color-kobalt-600` | `#1E3FC7` | Warna utama: latar hero, tombol kobalt, tautan | putih di atasnya 8,11 |
| `--color-kobalt-700` | `#1733A6` | Hover tombol kobalt | putih 10,19 |
| `--color-kobalt-300` | `#5577F0` | **Dekorasi saja** (titik halftone) | jangan untuk teks |
| `--color-kobalt-50` | `#EEF2FF` | Latar kartu, bagian berselang | ink 16,89 |
| `--color-kuning-400` | `#FFCD1C` | Aksen: tombol utama, sorotan, maskot | ink 12,59 |
| `--color-kuning-100` | `#FFF4C2` | Latar badge dan catatan | ink 17,06 |
| `--color-ink` | `#111111` | Teks utama, garis komponen, bayangan | di putih 18,88 |
| `--color-ink-muted` | `#3F3F46` | Teks kedua | di putih 10,44 · di kobalt-50 9,34 |
| `--color-putih` | `#FFFFFF` | Latar halaman | |
| `--color-on-kobalt-muted` | `#DCE3FF` | Teks kedua di atas kobalt | 6,36 |
| `--color-border-subtle` | `#A1A1AA` | Garis pemisah dekoratif saja | 2,56 (bukan untuk teks/batas input) |
| `--color-error` | `#B42318` | Pesan galat | di putih 6,57 |
| `--color-success` | `#0B6B45` | Pesan berhasil | di putih 6,56 |
| `--color-disabled-bg` / `-ink` | `#F4F4F5` / `#52525B` | Tombol nonaktif | |

**Warna status pesanan.** Status selalu ditulis dengan kata, tidak hanya dibedakan dengan warna.

| Status | Teks | Latar | Kontras |
|---|---|---|---|
| Menunggu bayar (pending) | `#7A4A00` | `#FFF4C2` | 6,76 |
| Lunas (paid) | `#0B5D3F` | `#DDF3E8` | 6,81 |
| Gagal (failed) | `#9B1C1C` | `#FDE4E4` | 6,75 |
| Kedaluwarsa (expired) | `#3F3F46` | `#E8E8EC` | 8,55 |

**Kuning di atas kobalt: 5,40:1.** Boleh untuk judul dan teks tebal. Kontras dihitung dengan rumus WCAG, dan semua pasangan teks di atas lolos 4,5:1.

**Larangan:**
- Teks putih di atas `kobalt-300`, karena kontrasnya hanya 3,97.
- Teks di atas titik-titik halftone. Shader sudah mengosongkan area teks.
- `border-subtle` sebagai garis kolom input. Pakai garis ink 2 px.

## 3. Huruf

- **Judul:** Bricolage Grotesque 800 untuk judul, harga, dan wordmark. Cadangannya DM Sans, lalu system-ui, lalu sans-serif.
- **Isi:** DM Sans 400, 500, dan 700 untuk teks isi, tombol, dan label. Cadangannya system-ui, lalu sans-serif.
- Keduanya gratis dari Google Fonts (lisensi OFL). Dimuat di Milestone 4 dengan `font-display: swap`.

| Token | Ukuran / tinggi baris (px) | Pemakaian |
|---|---|---|
| `--text-xs` | 12 / 16 | Keterangan kecil |
| `--text-sm` | 14 / 20 | Label, teks sekunder, tombol |
| `--text-base` | 16 / 24 | Isi halaman (minimum isi) |
| `--text-lg` | 18 / 28 | Pengantar |
| `--text-xl` | 20 / 28 | Sub judul |
| `--text-2xl` | 24 / 32 | Judul kartu |
| `--text-3xl` | 32 / 38 | Judul bagian |
| `--text-4xl` | 44 / 48 | Judul hero (HP besar/tablet) |
| `--text-5xl` | 56 / 60 | Judul hero desktop |

## 4. Spasi (kelipatan 4 px)

`--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-5` 20 · `--space-6` 24 · `--space-8` 32 · `--space-10` 40 · `--space-12` 48 · `--space-16` 64 · `--space-20` 80 (px). Sama dengan skala bawaan Tailwind.

## 5. Bentuk, garis, bayangan

| Token | Nilai | Pemakaian |
|---|---|---|
| `--radius-sm` | 6 px | Badge kecil, checkbox |
| `--radius-md` | 10 px | Tombol, input |
| `--radius-lg` | 16 px | Kartu produk, panel |
| `--radius-xl` | 24 px | Hero, bagian besar |
| `--radius-full` | 9999 px | Badge status (pil) |
| `--border-width` | 2 px `#111111` | Garis tombol, input, kartu |
| `--shadow-sm` | `3px 3px 0 #111111` | Tombol normal |
| `--shadow-md` | `4px 4px 0 #111111` | Kartu |
| `--shadow-lg` | `6px 6px 0 #111111` | Tombol saat hover, kartu besar |

Bayangan selalu keras (tanpa blur) dan jatuh ke kanan-bawah. Tidak ada gradasi ungu, efek kaca, atau bayangan lembut tebal.

## 6. Komponen dan keadaannya

- **Tombol utama:** latar kuning, teks ink, garis 2 px ink, radius md, `shadow-sm`, tinggi minimal 44 px.
  - Hover: naik 2 px, bayangan menjadi `shadow-lg`.
  - Ditekan: bayangan 0, tombol turun 3 px.
- **Tombol kedua:** sama, dengan latar putih. Di atas kobalt, tombol kobalt memakai teks putih dan hover `kobalt-700`.
- **Label tombol hero:** "Lihat Template" (gulir ke jejeran 3 template) dan "Cara Beli". Semula "Lihat TaskFlow"; diganti di Milestone 3 karena sekarang ada 3 template. Jangan pakai label untuk fitur yang belum ada (misalnya "Lihat Demo").
- **Fokus keyboard:** garis luar 3 px `kobalt-600` dengan jarak 2 px. Di atas kobalt, garisnya kuning. Garis fokus tidak boleh dihapus.
- **Nonaktif:** latar `disabled-bg`, teks `disabled-ink`, garis `border-subtle`, tanpa bayangan.
- **Input:** garis 2 px ink, radius md, label di atas, pesan galat merah di bawah.
- **Badge "Baru":** latar ink, teks kuning, bentuk pil.

## 7. Gerak

| Token | Nilai | Pemakaian |
|---|---|---|
| `--duration-fast` | 150 ms | Hover, tekan |
| `--duration-base` | 250 ms | Muncul/hilang |
| `--ease-out` | `cubic-bezier(.2,.8,.2,1)` | Semua transisi |

- **Maskot di hero:** Tara menggelinding dari kanan ke kiri, satu lintasan 7 detik, berulang. Di desktop ia hanya bergerak di separuh kanan hero (area panggung dengan `overflow: hidden`) dan memudar sebelum area judul. Jadi Tara tidak pernah menutupi judul dan subjudul. Di HP (lebar 480 px ke bawah) maskot besar tidak ditampilkan supaya hero pendek dan pengguna tidak perlu banyak scroll. Tara tetap terlihat di logo.
- **Latar hero:** shader halftone di `docs/shaders/halftone.glsl`. Titik 24 px `#5577F0` di atas kobalt bergelombang, dan membesar di dekat kursor. Titik memenuhi seluruh ruang di kanan tulisan: kode website mengukur ujung kanan judul, subjudul, dan tombol, lalu mengirimnya ke uniform `u_edge` shader. Tepi kiri memudar perlahan dari 200 px sebelum ujung tulisan sampai 260 px sesudahnya: titik makin kecil dan warnanya makin samar, jadi tidak ada garis batas. Efek kursor ikut memudar di area itu. Di HP titik hanya ada di pojok kanan atas (di belakang tombol menu) dan diam, tanpa gelombang (uniform `u_mobile` = 1 di desain). Di desktop, area teks dan pita menu tetap polos, termasuk saat kursor lewat.
- **Tombol jeda:** di HP hero tidak bergerak, jadi tombol jeda tidak perlu. Di desktop, setiap hero yang bergerak wajib punya tombol "Jeda animasi" (minimal 44 px, `aria-pressed`) yang menghentikan Tara dan shader. Aturan Anti-Slop R-39 mewajibkan ini untuk gerak yang lebih dari 5 detik.
- **Kurangi animasi:** dengan `prefers-reduced-motion: reduce`, maskot diam di kanan dan shader digambar sekali lalu berhenti. Pratinjau web sudah menerapkan keduanya.
- **Perubahan pemilik setelah Milestone 6 di-deploy:** (1) hero beranda menjadi kotak biru bersudut bulat (`radius-xl`, garis 2 px ink) selebar isi halaman, di bawah header putih, karena hero selebar layar terasa terlalu lebar di layar besar. Titik HP sekarang ada di pojok kanan atas kotak, bukan di belakang tombol menu. (2) **Tombol "Jeda animasi" dihapus** atas keputusan pemilik. Ini bertentangan dengan aturan tombol jeda di atas, Anti-Slop R-39, dan WCAG 2.2.2 (gerak otomatis lebih dari 5 detik harus bisa dihentikan). Yang tersisa: `prefers-reduced-motion` tetap menghentikan semua gerak, dan animasi berhenti saat hero tidak terlihat. Kalau nanti perlu lulus audit aksesibilitas, pilihan paling ringan: animasi berhenti sendiri setelah sekali jalan.
- **Di website (Milestone 6, `src/components/HeroBeranda.astro`):** shader dibaca langsung dari `docs/shaders/halftone.glsl`. Di HP, titik diam digambar dengan kanvas 2D memakai rumus yang sama (tanpa WebGL), supaya HP tidak berat. WebGL dan Tara baru dinyalakan setelah halaman selesai dimuat. Tara hanya tampil kalau ruang di kanan tulisan minimal 260 px (misalnya tidak tampil di 768 px). Animasi berhenti saat hero tidak terlihat di layar. Tulisan tombol tetap "Jeda animasi"; keadaannya dibaca lewat `aria-pressed` dan tampilan tombol tertekan.

## 7a. Arah dan alasan (hasil audit Anti-Slop)

Audit lengkap ada di `docs/anti-slop/audit-001-2026-12-14.md`.

- **Dial desain:**
  - ENERGY 3: berani, blok warna penuh.
  - RHYTHM 2: konsisten, dengan sesekali jeda yang berbeda.
  - MOTION 2: hover, ditambah satu gerak utama di hero.
  - Satu fokus per layar: di hero, fokusnya judul.
- **Motif identitas:** Tara dan titik halftone. Keduanya hanya muncul di tempat yang ditentukan.
- **Kenapa bintang:** Tara adalah "bintang" dari semesTAR, sebuah karakter dengan nama, wajah, dan kacamata. Jangan pakai ikon bintang atau kilau lain di UI (rating, hiasan, ikon "AI"), supaya bintang hanya milik Tara.
- **Kenapa titik halftone:** mengambil motif cetakan komik/pop, cocok dengan gaya Pop Blok. Titik hanya di hero, tidak di bagian lain, dan tidak di belakang teks.
- **Bayangan keras:** hanya untuk elemen yang bisa diklik (tombol, kartu produk yang bisa dibuka) dan Tara. Kartu informasi, input, dan badge tanpa bayangan, supaya bayangan tetap berarti "bisa diklik".
- **Aksen kuning:** kuning penuh hanya untuk tombol utama dan Tara. Badge "Baru" boleh hitam dengan teks kuning (kecil). Status menunggu memakai kuning muda.
- **Font papan kerja:** JetBrains Mono dan label kapital renggang hanya dipakai di papan desain pen.dev, tidak di website.
- **Tampilan HP:** dirancang di frame `Hero HP · Pop Blok` (lebar 375 px). Judul 32 px, tombol selebar layar setinggi 48 px, menu jadi satu tombol 44 px, tanpa maskot besar dan tanpa animasi. Tinggi hero di HP sekitar 470 px. Di pratinjau web, lebar 375 px tidak memunculkan geser ke samping.
- **Untuk Milestone 3:** susun bagian halaman dari isi nyata TaskFlow, jangan dari template. Jangan pakai testimoni atau angka buatan, FAQ generik, deretan 3 kartu fitur yang identik, atau footer 4 kolom bawaan. Setiap halaman punya satu `<h1>`.

## 8. Nada tulisan

- Sapa pembaca dengan **"kamu"**: santai tapi sopan, kalimat pendek. Judul hero: "Kuliah lebih teratur, mulai dari satu template."
- Judul bergaya tanya-jawab seperti contoh di atas maksimal satu per halaman.
- Hanya tulis janji yang sudah dibuktikan sistem. Contoh: "File dikirim ke email setelah pembayaran berhasil", bukan "file langsung terkirim".
- Tombol memakai kata kerja jelas: "Beli Sekarang", "Cek Pesanan", "Unduh File".
- Jangan menulis klaim yang belum terbukti, misalnya "terlaris" atau "dipakai ribuan mahasiswa". Hindari juga kalimat huruf kapital semua dan emoji berlebihan.
- Pesan galat menjelaskan apa yang salah dan apa yang harus dilakukan. Contoh: "Email belum diisi. Isi dulu ya, supaya file bisa dikirim."

## 9. Kode token (siap salin, Milestone 4)

```css
:root {
  --color-kobalt-600: #1E3FC7;
  --color-kobalt-700: #1733A6;
  --color-kobalt-300: #5577F0;
  --color-kobalt-50: #EEF2FF;
  --color-kuning-400: #FFCD1C;
  --color-kuning-100: #FFF4C2;
  --color-ink: #111111;
  --color-ink-muted: #3F3F46;
  --color-putih: #FFFFFF;
  --color-on-kobalt-muted: #DCE3FF;
  --color-border-subtle: #A1A1AA;
  --color-error: #B42318;
  --color-success: #0B6B45;
  --color-disabled-bg: #F4F4F5;
  --color-disabled-ink: #52525B;

  --font-heading: "Bricolage Grotesque", "DM Sans", system-ui, sans-serif;
  --font-body: "DM Sans", system-ui, sans-serif;

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-full: 9999px;

  --border-width: 2px;
  --shadow-sm: 3px 3px 0 #111111;
  --shadow-md: 4px 4px 0 #111111;
  --shadow-lg: 6px 6px 0 #111111;

  --duration-fast: 150ms;
  --duration-base: 250ms;
  --ease-out: cubic-bezier(.2, .8, .2, 1);
}
```

Untuk Tailwind v4, nilai di atas bisa dipetakan ke `@theme`, misalnya `--color-kobalt-600` menjadi kelas `bg-kobalt-600`. Skala spasi dan ukuran teks memakai bawaan Tailwind, kecuali `text-4xl` dan `text-5xl` yang disesuaikan.

## 10. Alternatif yang ditolak

| Alternatif | Alasan ditolak |
|---|---|
| Identitas hijau minimalis tanpa maskot (versi pertama M2) | Ditolak pemilik; diganti arah biru-kuning dengan maskot. |
| Arah 01 Kampus Cerah, 02 Observatorium, 03 Lembar Kerja, 05 Fokus Tenang | Pemilik memilih Pop Blok karena paling mencolok untuk promosi media sosial mahasiswa. Keempatnya tetap ada di `STUDORA.pen` sebagai arsip. |
| Maskot bintang versi pertama (tanpa kacamata) | Pemilik ingin lebih profesional tapi tetap gemes. Diganti dengan bintang yang lebih gemuk dan berkacamata. |
| Logo C STUDORA: maskot menggantikan huruf O ("STUD★RA") | Kurang jelas dibaca sekilas. |
| Maskot menggantikan huruf A di STUDORA (dicoba pemilik) | Membingungkan dibaca. |
| Logo B STUDORA sebagai logo utama | Dipakai khusus untuk media sosial; untuk header website, logo A lebih hemat tempat. |
| Titik halftone kecil `#3456DA` 14 px | Gerakannya tidak terlihat (kontras dengan latar 1,35:1). Diganti titik 24 px `#5577F0`, hanya di sisi kanan. |
| Pil eyebrow "Organize Your College Life." di atas judul hero | Pola dekorasi khas AI (audit no. 13). Tagline dipindah ke bawah wordmark. |
| Tombol "Lihat Demo" | Demo belum ada, jadi tombolnya palsu (audit no. 4). Diganti "Lihat Isi Template". |
| Tombol "Cara Kerja" | Terlalu umum (audit no. 14). Diganti "Cara Beli". |
| Kalimat "file langsung terkirim" | Belum terbukti (audit no. 5). Diganti "file dikirim ke email setelah pembayaran berhasil". |
| Semestar A: STAR di kotak kuning bergaris (stiker) | Pemilik memilih B yang lebih sederhana dan ringan. |
| Semestar C: huruf A di STAR diganti bintang Tara | Kurang terbaca di ukuran kecil. |
| Nama maskot tetap Dora | Nama Dora berasal dari stuDORA, jadi tidak nyambung lagi. Diganti Tara (dari semesTAR). |

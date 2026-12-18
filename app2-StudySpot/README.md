# StudySpot

**Temukan tempatmu. Temukan fokusmu.**

StudySpot adalah direktori digital yang membantu pelajar, mahasiswa, dan siapa saja menemukan tempat yang cocok untuk belajar, membaca, mengerjakan tugas, atau bekerja di Kota Semarang.

🌐 **Website:** [https://proyek-lab-pemrograman.pages.dev/](https://proyek-lab-pemrograman.pages.dev/)

---

## Tentang StudySpot

Informasi mengenai tempat belajar sering tersebar di berbagai platform. Pengguna perlu mencari sendiri informasi tentang lokasi, harga, fasilitas, jam operasional, dan karakter setiap tempat.

StudySpot hadir untuk mengumpulkan informasi tersebut dalam satu platform agar pengguna lebih mudah menemukan ruang yang sesuai dengan kebutuhan dan preferensi mereka.

Direktori ini mencakup berbagai jenis tempat, mulai dari cafe dan coffee shop hingga coworking space, perpustakaan, book cafe, creative space, dan ruang publik.

## Fitur Utama

### 1. Homepage
Halaman utama yang memperkenalkan StudySpot, menampilkan kategori tempat, rekomendasi awal, dan akses menuju direktori.

### 2. Explore Places
Halaman untuk menjelajahi berbagai tempat belajar dengan fitur:
- Pencarian berdasarkan nama, alamat, kecamatan, dan kategori.
- Filter berdasarkan kategori, kecamatan, fasilitas, dan kisaran harga.
- Pengurutan berdasarkan nama dan harga.
- Tampilan daftar (List View) dan peta (Map View).

### 3. Detail Tempat
Menampilkan informasi setiap tempat, seperti:
- Nama dan kategori tempat.
- Alamat dan kecamatan.
- Jam operasional.
- Kisaran harga.
- Fasilitas yang diketahui tersedia.
- Sumber informasi.
- Foto dan lokasi apabila tersedia.

### 4. Map View
Menampilkan lokasi tempat menggunakan peta interaktif berbasis Leaflet dan OpenStreetMap. Pin hanya ditampilkan untuk tempat yang memiliki koordinat valid.

### 5. Dukung StudySpot
Halaman dukungan sukarela untuk membantu pengembangan dan pemeliharaan StudySpot melalui QRIS.

### 6. Tentang StudySpot
Halaman yang menjelaskan latar belakang, tujuan, nilai, dan konsep pengembangan StudySpot.

## Database Tempat

Database StudySpot saat ini mencakup **50 tempat unik di Kota Semarang** yang terdiri dari beberapa kategori:

- Cafe dan Coffee Shop.
- Coworking Space.
- Library / Perpustakaan.
- Book Cafe.
- Creative Space.
- Public Space.

Data utama disimpan dalam:

`src/data/places.json`

Informasi yang belum ditemukan atau belum dapat diverifikasi tidak diisi dengan perkiraan. Karena itu, beberapa tempat mungkin belum memiliki foto, harga, jam operasional, fasilitas, atau koordinat.

## Teknologi yang Digunakan

| Teknologi | Kegunaan |
|---|---|
| React | Membangun antarmuka website |
| Vite | Development dan production build |
| JavaScript | Logika aplikasi |
| CSS | Styling dan responsive design |
| Leaflet | Peta interaktif |
| React Leaflet | Integrasi Leaflet dengan React |
| OpenStreetMap | Penyedia tampilan peta |
| Cloudflare Pages | Hosting dan deployment |

## Menjalankan Project Secara Lokal

### Prasyarat

Pastikan Node.js dan npm sudah terpasang pada komputer.

### 1. Masuk ke Folder Project

```bash
cd app2-StudySpot
```

### 2. Install Dependency

```bash
npm install
```

### 3. Jalankan Development Server

```bash
npm run dev
```

Buka alamat lokal yang ditampilkan oleh Vite, biasanya:

`http://localhost:5173`

### 4. Production Build

Untuk memeriksa apakah project dapat dibangun menjadi versi produksi:

```bash
npm run build
```

### 5. Preview Production Build

```bash
npm run preview
```

**Catatan untuk pengguna Windows PowerShell:** apabila perintah `npm` mengalami kendala, gunakan `npm.cmd` sebagai penggantinya, misalnya `npm.cmd run dev`.

## Deployment

StudySpot menggunakan **Cloudflare Pages** untuk hosting dan deployment website.

Konfigurasi build yang digunakan:

| Pengaturan | Nilai |
|---|---|
| Framework Preset | React (Vite) |
| Root Directory | `app2-StudySpot` |
| Production Branch | `main` |
| Build Command | `npm run build` |
| Build Output Directory | `dist` |

Website dapat diakses melalui:

**[https://proyek-lab-pemrograman.pages.dev/](https://proyek-lab-pemrograman.pages.dev/)**

Deployment terhubung dengan repository GitHub sehingga perubahan pada branch production dapat memicu build dan deployment otomatis.

## Pengembangan Selanjutnya

Pengembangan StudySpot dapat dilanjutkan dengan:
- Melengkapi dan memperbarui informasi tempat belajar.
- Meningkatkan akurasi koordinat lokasi.
- Melengkapi foto dan informasi fasilitas.
- Menyempurnakan tampilan serta pengalaman pengguna.
- Mengembangkan fitur berdasarkan kebutuhan pengguna.

---

**StudySpot — Temukan tempatmu. Temukan fokusmu.**

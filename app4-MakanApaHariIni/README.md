# Makan Apa Hari Ini

Pengacak makanan berbasis lokasi untuk Semarang. Flask + SQLite + HTML/CSS/JS biasa, tanpa framework front-end.
# live Url Vercel 
https://proyek-lab-pemrograman-v9rz-ion33dmp2-fndihilmi.vercel.app/
## Fitur

- Lokasi realtime lewat `watchPosition` atau pilih cepat area Semarang (*Tembalang*, *Simpang Lima*, *Kota Lama*, atau klik peta langsung); daftar dimuat ulang otomatis bila kamu berpindah lebih dari 100 m.
- **Ambil resto langsung dari peta (Mode Hybrid):** aplikasi otomatis mengambil restoran sekitar lokasi aktif dari **Google Places API (New)** bila `GOOGLE_PLACES_API_KEY` diisi di `.env`, atau otomatis memakai **OpenStreetMap Overpass API** (gratis tanpa API key) lalu menyimpannya ke cache SQLite (`makanapahariini.db`) bersama data kurasi.
- Filter: pencarian nama resto/menu (`q`), kategori makanan, rentang harga (pilihan cepat + min/maks), radius maksimal, rating minimal.
- "Pilih untukku" mengacak satu menu yang lolos semua filter. "Bukan yang ini" tidak mengulang menu yang sudah dilewati.
- Daftar resto: **Hits** (ulasan terbanyak 14 hari terakhir), **Baru** (ditandai baru dalam 30 hari terakhir), **Populer** (ulasan terbanyak), **Terdekat**.
- Detail resto: menu dan harga, rating dan sebarannya, ulasan, formulir ulasan, rute ke Google Maps, dan sumber data.
- Peta interaktif otomatis menggunakan **OpenStreetMap + Leaflet** (tanpa API key) beserta lingkaran radius, atau Google Maps bila `GOOGLE_MAPS_API_KEY` diisi.

## Menjalankan

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # Windows: copy .env.example .env
# buka .env dan isi kuncinya (lihat bagian "Kunci Google")
python import_places.py          # isi koordinat + rating Google untuk resto Semarang
python app.py
```

Buka http://127.0.0.1:5000. Aplikasi langsung membaca file database `makanapahariini.db` yang sudah disertakan (23 resto nyata dengan menu dan sumbernya). `data/semarang.json` hanya dipakai bila file database dihapus; saat itu database dibuat ulang dari JSON tersebut.

Untuk menambah data, buka `makanapahariini.db` dengan DB Browser for SQLite (gratis), lalu isi tabel `restaurants` dan `menu_items`. Setiap baris `restaurants` harus punya `name`, `category`, dan `created_at`; harga di `menu_items.price` berupa angka rupiah.

Lokasi browser hanya bekerja di `localhost` atau HTTPS. Bila diakses dari ponsel lewat alamat IP biasa (http), izin lokasi ditolak browser dan aplikasi memakai lokasi awal (Tembalang; ubah lewat `DEFAULT_LAT` dan `DEFAULT_LNG`).

## Data resto

Data awal di `data/semarang.json` adalah **23 resto nyata** di Semarang dan sekitar Undip Tembalang, dikurasi dari artikel media. Tiap resto menyimpan `source_url` dan tanggal artikelnya, dan ditampilkan di halaman detail.

Yang ada di data kurasi: nama, alamat, jam buka, dan harga **yang tertulis di artikel**. Yang tidak ada:

- **Koordinat, rating, dan ulasan.** Diisi oleh `import_places.py` dari Google Places. Sebelum skrip itu dijalankan, resto belum punya koordinat sehingga tidak lolos filter radius (aplikasi menampilkan peringatan; pilih radius "Semua" untuk melihatnya).
- **Harga yang pasti.** Artikel biasanya hanya menyebut kisaran, jadi harga diberi label `mulai`, `±`, atau `maks`. Artikel Mojok bertanggal 2022 sehingga harganya kemungkinan sudah naik. Cek ulang sebelum dipakai di laporan.
- **Menu lengkap.** Resto yang harganya tidak disebut artikel muncul di daftar tetapi tidak ikut diacak. Lengkapi lewat `data/semarang.json` (tambah item di `menu`), lalu hapus `makanapahariini.db` dan jalankan ulang `app.py` dan `import_places.py`.
- **Penanda "Baru".** Tidak ada sumber untuk tanggal buka, jadi tab Baru kosong sampai kamu mengisi `"opened": "YYYY-MM-DD"` pada resto yang memang baru buka.

### Kunci Google

Pakai **dua kunci terpisah** di Google Cloud Console:

| Kunci | Dipakai oleh | API yang diaktifkan | Pembatasan |
| --- | --- | --- | --- |
| `GOOGLE_MAPS_API_KEY` | Peta di browser | Maps JavaScript API | HTTP referrer (domainmu atau `http://localhost:5000/*`) |
| `GOOGLE_PLACES_API_KEY` | `import_places.py` | Places API (New) | Alamat IP komputer/servermu |

Kunci peta tetap terlihat oleh pengunjung karena dimuat di browser, jadi pembatasan referrer dan batas kuota harian wajib. Kunci Places jangan pernah dikirim ke browser. Places API (New) butuh penagihan aktif; cek harga dan kuota gratis terbaru di halaman harga Google sebelum menjalankan impor besar.

### Mengimpor dari Google Places

```bash
python import_places.py --dry-run        # lihat hasil pencocokan tanpa menulis
python import_places.py                  # isi koordinat, place_id, rating, jumlah ulasan
python import_places.py --with-reviews   # ikut simpan maksimal 5 ulasan Google per resto
python import_places.py --refresh        # perbarui semua (jalankan tiap < 30 hari)
python import_places.py --discover "warung makan Tembalang" --category Nasi
```

Skrip mencocokkan nama resto dengan hasil pencarian (harus mirip dan berada di kotak koordinat Kota Semarang). Yang tidak cocok dilaporkan sebagai `TAK COCOK`; perbaiki kolom `query` di JSON bila perlu. Resto hasil `--discover` belum punya menu, jadi hanya muncul di daftar.

**Syarat layanan Google.** Konten Google (rating, ulasan, koordinat) hanya boleh disimpan sementara, sehingga `--refresh` perlu dijalankan paling lambat tiap 30 hari, dan atribusi "Google" harus tetap tampil (sudah ada di aplikasi). Untuk tugas kuliah ini wajar, tetapi untuk produk yang dirilis publik sebaiknya ambil rating dan ulasan langsung dari API saat ditampilkan. Ulasan Google dimatikan secara bawaan (`--with-reviews`) karena alasan ini. Rating tampilan adalah gabungan rating Google (berbobot jumlah ulasannya) dan ulasan pengguna aplikasi.

## Struktur

```
app.py              Flask: halaman, API JSON, skema SQLite
import_places.py    Impor koordinat/rating dari Google Places API (New)
seed_data.py        Memuat data/semarang.json ke database
data/semarang.json  Data resto kurasi + sumbernya
templates/, static/ Antarmuka
tests/test_app.py   Uji otomatis (respons Google dipalsukan)
```

Uji: `python -m unittest discover -s tests -v`

## API ringkas

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/restaurants?lat&lng&radius&category&min_price&max_price&min_rating&list=hits\|baru\|populer\|terdekat` | Daftar resto |
| `GET /api/random?...&exclude=1,2` | Satu menu acak yang lolos filter |
| `GET /api/restaurants/<id>` | Detail, menu, ulasan |
| `POST /api/restaurants/<id>/reviews` | Kirim ulasan `{rating, author, comment}` |
| `GET /api/categories`, `GET /api/status` | Kategori; jumlah resto tanpa koordinat |

## Catatan

- Belum ada login, jadi satu orang bisa mengirim banyak ulasan. Sesuai cakupan MVP (US-07 login Google masih di backlog).
- Server pengembangan Flask tidak untuk produksi. Gunakan gunicorn atau waitress di belakang HTTPS bila di-deploy.

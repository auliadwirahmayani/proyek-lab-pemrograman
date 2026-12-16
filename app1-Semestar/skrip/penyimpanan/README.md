# File produk (template berbayar)

File template asli (TaskFlow, GradeFlow, MoneyFlow) **tidak disimpan di repo**, karena repo ini publik. Siapa pun bisa mengunduhnya dari GitHub tanpa membayar. File asli hanya ada di:

1. Laptop pemilik, di folder di luar repo (`produk-asli/`, satu tingkat di atas `proyek-lab-pemrograman/`). Isinya program pembuat template, skrip uji Excel, dan hasilnya.
2. Workers KV `semestar-files` (binding `FILES`), dengan kunci `templates/<slug>.xlsx`. KV tidak punya alamat publik, jadi file hanya bisa diambil lewat link unduhan bertoken.

## Mengganti template di toko

1. Salin file asli ke `app1-Semestar/.wrangler/file-produk/<slug>.xlsx` (folder `.wrangler/` di-.gitignore).
2. Unggah ke KV:
   - lokal: `npm run file:upload:local`
   - online: `npm run file:upload:remote` (butuh login Cloudflare, tanyakan pemilik dulu)
3. Uji satu unduhan, karena perubahan KV bisa butuh beberapa saat untuk terlihat di semua lokasi.

Anggota yang tidak punya file asli bisa memakai file CONTOH: `npm run file:contoh`. Perintah ini tidak menimpa file yang sudah ada, kecuali ditambah `-- --timpa`.

## Gambar pratinjau

Gambar di halaman produk (`public/pratinjau/<slug>-<n>.webp`) adalah foto setiap lembar dari Excel. Gambar ini memang publik, seperti etalase toko. Urutan `<n>` sama dengan urutan `lembar` di `src/data/products.json`.

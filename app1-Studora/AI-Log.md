# AI Log — Studora

## Milestone 0 — Persiapan repository bersama dan folder app1-Studora (13 Desember 2026)
- AI/harness: Claude Code (aplikasi desktop), model Claude Sonnet 5.5
- Tujuan penggunaan AI: memeriksa repo hasil clone, lalu membuat README, .gitignore, dan entri AI Log pertama.
- Prompt penting: "check folder app1-Studora di clone, apakah kita bisa mulai milestone 0 sesuai roadmap?"
- File dibuat/diubah: app1-Studora/README.md, app1-Studora/AI-Log.md, app1-Studora/.gitignore
- Hasil: repo terhubung ke origin (auliadwirahmayani/proyek-lab-pemrograman), branch main, identitas commit mayranabilakin.
- Kendala dan solusi: izin push baru terbukti saat push pertama (dry-run tidak cukup sebagai bukti).
- Keputusan teknis: memakai AI-Log.md yang sudah ada, bukan LOG-AI.md, agar tidak ada dua log. Perintah git yang dijalankan: git pull, git status, git add app1-Studora, git commit, git push.
- Diperiksa manual: ya, remote, branch, dan identitas commit dicek lewat git remote -v, git branch, git config.

## Milestone 1 — Riset, keputusan teknis, dan validasi akses Sumopod (14 Desember 2026)
- AI/harness: Claude Code (aplikasi desktop), model Claude Sonnet 5.5
- Tujuan penggunaan AI: membaca dua screenshot dashboard Sumopod, meriset batas paket gratis (Cloudflare Pages/D1/R2, Resend), dan menyusun dokumen docs/.
- Prompt penting: "TaskFlow dulu, harga kamu usulkan aja"
- File dibuat/diubah: docs/keputusan-teknis.md, docs/fitur.md, docs/sumopod-notes.md
- Hasil: akses Managed Payment terbukti; KYC Live terbuka untuk Individual; ditemukan metode QRIS Instant (koreksi roadmap). Harga usulan Rp 25.000 untuk TaskFlow.
- Kendala dan solusi: dokumentasi Sumopod tidak memuat skema respons, endpoint status, dan batas nominal; dicatat sebagai "belum jelas". Screenshot tidak di-commit karena menampilkan 4 karakter terakhir API key.
- Keputusan teknis: peluncuran hanya TaskFlow; harga dan refund adalah usulan AI yang belum diuji ke pasar. Pages vs Workers diputuskan di Milestone 4. Sumber: developers.cloudflare.com (Pages, D1, R2) dan resend.com/pricing, dibaca lewat pencarian web, bukan lewat akun.
- Diperiksa manual: sebagian. Screenshot dashboard dilihat pemilik; angka batas gratis belum dicek langsung di halaman resmi oleh manusia.

## Milestone 1 (revisi) — Harga TaskFlow diubah ke Rp 15.000 (14 Desember 2026)
- AI/harness: Claude Code (aplikasi desktop), model Claude Sonnet 5.5
- Tujuan penggunaan AI: menghitung ulang biaya QRIS dan menyesuaikan docs/fitur.md setelah pemilik menilai Rp 25.000 terlalu mahal.
- Prompt penting: "harga kemahalan gasi? kalau 15k?"
- File dibuat/diubah: docs/fitur.md, AI-Log.md
- Hasil: harga Rp 15.000; biaya QRIS Rp 405 (terima Rp 14.595), QRIS Instant Rp 525 (terima Rp 14.475).
- Keputusan teknis: harga peluncuran rendah karena belum ada ulasan; keputusan harga ada pada pemilik proyek, bukan data pasar.
- Diperiksa manual: ya, pemilik menyetujui perubahan harga di chat.

## Milestone 2 — Branding dan design system (14 Desember 2026)
- AI/harness: Claude Code (aplikasi desktop), model Claude Sonnet 5.5
- Tujuan penggunaan AI: menyusun identitas visual (logo SVG, palet, font, bentuk, nada tulisan) dan design tokens.
- Prompt penting: "Kerjakan Milestone 2 (branding dan design system)"; jawaban pemilik atas pertanyaan: kesan "bersih dan minimalis", nada "netral sopan (Anda)".
- File dibuat/diubah: public/brand/logo-mark.svg, logo-full.svg, logo-mark-white.svg, favicon.svg, docs/design-system.md, AI-Log.md
- Hasil: palet hijau tunggal di atas putih, font Plus Jakarta Sans + Inter, radius 6/10/16, skala spasi 4 px, skala teks 12-40 px. Kontras semua pasangan teks/latar utama dihitung dengan rumus WCAG: semua di atas 4,5:1. Logo dirender dengan Edge headless pada 96, 32, 24, 16 px dan tetap terbaca.
- Kendala dan solusi: kombinasi teks gelap di atas hijau utama hanya 2,59:1, jadi dilarang dan diganti teks putih (6,48:1). Warna garis input `#8FA39A` hanya 2,67:1 terhadap putih, jadi garis input memakai warna muted. Wordmark di logo-full.svg masih berupa teks (bergantung font); perlu diubah ke path untuk materi cetak.
- Keputusan teknis: satu warna aksen hijau (mengingatkan pada spreadsheet, tidak generik seperti ungu gradasi). Alternatif ditolak: (1) palet hangat oranye/kuning, ditolak karena pemilik memilih minimalis dan oranye pada putih sulit mencapai kontras 4,5:1 untuk teks; (2) ikon grid/tabel sebagai logo, ditolak karena detail garis hilang pada 32 px dan terlalu mirip ikon spreadsheet umum; (3) maskot, ditolak karena opsional dan tidak sesuai kesan minimalis; (4) font display dekoratif, ditolak karena menurunkan keterbacaan dan menambah beban muat. Anti-Slop belum terpasang dari sesi ini (perintah /plugin diketik pengguna sendiri). Pen.dev tidak dipakai di sini (dijadwalkan Milestone 3).
- Diperiksa manual: sebagian. Kontras dihitung dengan skrip dan logo dilihat pada tangkapan layar; kesan visual akhir belum dinilai pemilik.

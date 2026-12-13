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

## Milestone 2 — Branding dan design system, arah Pop Blok (14 Desember 2026)
- AI/harness: Claude Code (aplikasi desktop), model Claude Opus 5.5, dengan MCP Pen.dev (Pencil) untuk mengedit STUDORA.pen.
- Tujuan penggunaan AI: membuat 5 arah desain biru-kuning beserta maskot bintang, logo, shader, design token, lalu mengekspor aset logo.
- Prompt penting: "buat 5 alternatif design direction untuk brand STUDORA ... berbasis biru dan kuning ... mascot bintang kuning yang lucu ... shader"; "masih sama bentuk bintang, hanya saja dibuat lebih profesional tapi gemes, pakai kacamata"; "aku pilih yang pop blok"; "logo A saja (nanti yg B untuk medsos)".
- File dibuat/diubah: public/brand/logo-horizontal.svg, logo-horizontal-putih.svg, logo-stacked.svg, logo-stacked-putih.svg, logo-mark.svg, favicon.svg; docs/design-system.md; docs/shaders/halftone.glsl; docs/anti-slop/audit-001-2026-12-14.md; AI-Log.md. File M2 versi lama (logo hijau, design-system lama) dihapus. Desain sumber ada di STUDORA.pen (di luar repo).
- Hasil: arah Pop Blok (kobalt #1E3FC7, kuning #FFCD1C, garis dan bayangan keras hitam), font Bricolage Grotesque 800 + DM Sans, maskot Dora (bintang berkacamata), logo horizontal sebagai logo utama dan logo bertumpuk untuk media sosial, token warna/spasi/radius/bayangan/gerak. Pratinjau web hero (HTML + WebGL) dibuat untuk menguji shader dan animasi maskot menggelinding.
- Kendala dan solusi: (1) versi M2 pertama (hijau, tanpa maskot) ter-push dari chat lain tanpa persetujuan bertahap; dibatalkan dan dibuat ulang. (2) Kuota gambar pen.dev habis, jadi maskot digambar sebagai vektor sederhana dari bentuk dasar. (3) Shader di kanvas pen.dev terasa lambat mengikuti kursor karena kanvas menggambar ulang semua elemen; diatasi dengan pratinjau web di browser. (4) Titik halftone tidak terlihat bergerak (kontras 1,35:1); diperbesar dan dibatasi di sisi kanan agar teks tetap terbaca.
- Keputusan teknis: logo diekspor ke SVG dengan teks diubah menjadi path agar tidak bergantung font. Alternatif yang ditolak beserta alasannya dicatat di docs/design-system.md bagian 10. Skill IP as Logo tidak terpasang di sesi ini, jadi prinsipnya (maskot sebagai ikon logo) diterapkan manual. Anti-Slop belum terpasang (perintah /plugin harus diketik pemilik).
- Audit Anti-Slop: pemilik meminta penilaian ulang dengan aturan github.com/miqdadbadjuber/anti-slop sebelum commit. Plugin belum terpasang, jadi aturan dibaca dari GitHub dan diterapkan manual. Hasil: 18 temuan di docs/anti-slop/audit-001-2026-12-14.md. Semua diperbaiki kecuali no. 6 (tanda pisah di judul log, keputusan pemilik). Perbaikan utama: tombol jeda animasi, efek kursor tidak di belakang teks, klaim pengiriman disesuaikan, label tombol palsu diganti, hero versi HP 375 px.
- Revisi setelah push: pemilik meminta jembatan kacamata Dora dihapus karena mengganggu wajah. Jembatan dihapus dari semua Dora di STUDORA.pen (56 bagian), lalu 6 file logo di public/brand diekspor ulang.
- Diperiksa manual: sebagian. Pemilik memilih arah, maskot, dan logo dari tampilan di pen.dev, serta mencoba pratinjau web (gerak mulus, kecepatan maskot pas). Kontras warna dihitung dengan skrip rumus WCAG. Tampilan file SVG hasil ekspor belum dibuka satu per satu oleh pemilik.

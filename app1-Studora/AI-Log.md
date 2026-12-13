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

# AGENTS.md

BukuBalik — marketplace buku kuliah bekas (TanStack Start + React 19 + Tailwind 4 + shadcn/ui, deploy Netlify). Semua teks UI berbahasa Indonesia.

**Roadmap: lihat [PLAN.md](PLAN.md)** — milestone 1 selesai, lanjutkan dari milestone 2.

## Struktur
- `src/routes/` — `index` (landing), `katalog` (search params tervalidasi), `buku.$bookId`, `jual` (`?edit=id`), `dasbor` (`?tab=`), `masuk`.
- `src/components/` — `book-card`, `book-cover` (sampul SVG generatif / foto), `book-actions` (dialog pesan, tukar, laporan), `dashboard-panels`, `site-header/footer`, `ui/` (shadcn).
- `src/data/fixtures.ts` — tipe domain + data demo (semua `isDemo: true`).
- `src/lib/catalog.ts` — filter/sort/kueri katalog; ganti dengan kueri DB nanti.
- `src/lib/demo-store.ts` — store localStorage via `useSyncExternalStore` (SSR-safe; snapshot server = state awal). `demoActions` adalah titik ganti ke API.
- `src/styles.css` — tema: primary navy #172554, `brand` #2563EB, font Plus Jakarta Sans.

## Keputusan
- Listing demo menonaktifkan WhatsApp; tidak ada simulasi pembayaran sukses.
- Masuk/daftar memvalidasi form tetapi belum membuat akun (diarahkan ke akun demo `CURRENT_USER_ID`).
- Gunakan kelas tema (`bg-brand`, `text-primary`), bukan warna mentah.

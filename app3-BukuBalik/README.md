# BukuBalik

**Buku Lama, Kesempatan Baru.** Marketplace buku kuliah bekas untuk mahasiswa Indonesia: jual, beli, dan tukar buku.

## Teknologi
TanStack Start (React 19 + Vite + TypeScript), Tailwind CSS 4, Supabase Auth + PostgreSQL, dan Cloudflare Workers.

## Menjalankan lokal
```bash
pnpm install
pnpm dev
```

## Deploy ke Cloudflare Workers
Lihat `wrangler.jsonc`. Setelah dependency terpasang dan akun Cloudflare terhubung:
```bash
pnpm install
pnpm exec wrangler login
pnpm run deploy
```

## Supabase
Salin `.env.example` menjadi `.env` untuk pengembangan lokal, lalu isi URL dan public publishable/anon key dari project Supabase. Jangan pernah memasukkan service_role key ke browser atau repository. Lihat [SUPABASE_SETUP.md](./SUPABASE_SETUP.md).

## Status
UI dan alur demo tersedia. Integrasi database, autentikasi, upload gambar, pembayaran QRIS, dan pengujian produksi harus diverifikasi sebelum digunakan dengan transaksi nyata.

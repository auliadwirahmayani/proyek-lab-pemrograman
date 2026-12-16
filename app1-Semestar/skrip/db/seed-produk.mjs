// Menyalin daftar template dari src/data/products.json ke tabel products D1.
//
//   npm run db:seed:local   → database di laptop (.wrangler/)
//   npm run db:seed:remote  → database online
//
// Jalankan lagi setiap kali harga atau siapDijual di products.json berubah,
// karena server menghitung harga dari tabel products, bukan dari browser.
// Aman diulang: baris yang sudah ada diperbarui (upsert). Template yang
// dihapus dari products.json tidak dihapus dari database (pesanan lama masih
// merujuk ke sana), hanya ditandai tidak bisa dibeli (is_active = 0).

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const tujuan = process.argv[2];
if (tujuan !== "--local" && tujuan !== "--remote") {
  console.error("Pakai: node skrip/db/seed-produk.mjs --local atau --remote");
  process.exit(1);
}

const akar = join(dirname(fileURLToPath(import.meta.url)), "../..");
const produk = JSON.parse(
  readFileSync(join(akar, "src/data/products.json"), "utf8"),
);

const teks = (s) => `'${String(s).replaceAll("'", "''")}'`;
const baris = [];
for (const p of produk) {
  if (
    !/^[a-z0-9-]+$/.test(p.slug) ||
    !Number.isInteger(p.harga) ||
    p.harga <= 0
  ) {
    console.error(`products.json: data ${p.slug} tidak sah, seed dibatalkan.`);
    process.exit(1);
  }
  baris.push(
    `INSERT INTO products (slug, name, price, is_active, updated_at) VALUES (` +
      `${teks(p.slug)}, ${teks(p.nama)}, ${p.harga}, ${p.siapDijual ? 1 : 0}, ` +
      `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) ` +
      `ON CONFLICT (slug) DO UPDATE SET name = excluded.name, ` +
      `price = excluded.price, is_active = excluded.is_active, ` +
      `updated_at = excluded.updated_at;`,
  );
}
const daftarSlug = produk.map((p) => teks(p.slug)).join(", ");
baris.push(
  `UPDATE products SET is_active = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') ` +
    `WHERE slug NOT IN (${daftarSlug}) AND is_active = 1;`,
);

// File SQL sementara di .wrangler/ (sudah di-.gitignore).
const folder = join(akar, ".wrangler", "tmp");
mkdirSync(folder, { recursive: true });
const file = join(folder, "seed-produk.sql");
writeFileSync(file, baris.join("\n") + "\n");

const hasil = spawnSync(
  "npx",
  ["wrangler", "d1", "execute", "semestar-db", tujuan, `--file="${file}"`],
  { cwd: akar, stdio: "inherit", shell: true },
);
process.exit(hasil.status ?? 1);

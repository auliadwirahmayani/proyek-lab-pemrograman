// KHUSUS LAPTOP (Milestone 9): menandai satu pesanan uji sebagai "paid" dan
// membuat token unduhan untuk setiap template di pesanan itu.
//
//   npm run dev:tandai-lunas -- SMT-XXXXXXXXXXXXXXXXXXXX
//   npm run dev:tandai-lunas -- terbaru        (pesanan pending paling baru)
//   npm run dev:tandai-lunas -- terbaru --hari 7 --maks 5
//
// Skrip ini SELALU memakai database lokal (--local) dan menolak --remote.
// Di situs online, status paid hanya boleh datang dari webhook pembayaran
// yang terverifikasi (Milestone 11); tidak ada endpoint untuk menandai paid.
//
// Token ditampilkan SEKALI di layar dan tidak disimpan di mana pun; database
// hanya menyimpan SHA-256-nya. Menjalankan ulang untuk pesanan yang sama
// membuat token baru dan mengulang hitungan unduhan dari nol.

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const argumen = process.argv.slice(2);
if (argumen.some((a) => a.includes("remote"))) {
  console.error(
    "Ditolak: skrip ini hanya untuk database laptop. Status paid online hanya dari webhook.",
  );
  process.exit(1);
}

function ambilAngka(nama, bawaan) {
  const i = argumen.indexOf(nama);
  if (i === -1) return bawaan;
  const n = Number(argumen[i + 1]);
  if (!Number.isFinite(n)) {
    console.error(`${nama} harus angka.`);
    process.exit(1);
  }
  return n;
}
const hari = ambilAngka("--hari", 7);
const maks = ambilAngka("--maks", 5);
const nomorArg = argumen[0];
if (
  !nomorArg ||
  !(nomorArg === "terbaru" || /^SMT-[0-9A-Z]{20}$/.test(nomorArg))
) {
  console.error(
    "Pakai: npm run dev:tandai-lunas -- <nomor pesanan SMT-...|terbaru> [--hari 7] [--maks 5]",
  );
  process.exit(1);
}
if (!Number.isInteger(maks) || maks < 1) {
  console.error("--maks minimal 1.");
  process.exit(1);
}

const akar = join(dirname(fileURLToPath(import.meta.url)), "../..");

function d1(perintahAtauFile, json = false) {
  const arg = ["wrangler", "d1", "execute", "semestar-db", "--local"];
  if (perintahAtauFile.file) arg.push(`--file="${perintahAtauFile.file}"`);
  else arg.push(`--command="${perintahAtauFile.sql}"`);
  if (json) arg.push("--json");
  const hasil = spawnSync("npx", arg, {
    cwd: akar,
    shell: true,
    encoding: "utf8",
    stdio: json ? ["ignore", "pipe", "inherit"] : "inherit",
  });
  if (hasil.status !== 0) process.exit(hasil.status ?? 1);
  return json ? JSON.parse(hasil.stdout)[0].results : null;
}

const syaratPesanan =
  nomorArg === "terbaru"
    ? "o.id = (SELECT id FROM orders WHERE status = 'pending' ORDER BY created_at DESC LIMIT 1)"
    : `o.id = '${nomorArg}'`;
const isi = d1(
  {
    sql: `SELECT o.id, o.status, i.product_slug, i.product_name FROM orders o JOIN order_items i ON i.order_id = o.id WHERE ${syaratPesanan}`,
  },
  true,
);
if (isi.length === 0) {
  console.error("Pesanan tidak ditemukan di database laptop.");
  process.exit(1);
}
const nomor = isi[0].id;
if (isi[0].status !== "pending" && isi[0].status !== "paid") {
  console.error(`Pesanan ${nomor} berstatus ${isi[0].status}; tidak diubah.`);
  process.exit(1);
}

const sekarang = new Date();
const kini = sekarang.toISOString();
const batas = new Date(
  sekarang.getTime() + hari * 24 * 60 * 60 * 1000,
).toISOString();
const baris = [
  `UPDATE orders SET status = 'paid', paid_at = COALESCE(paid_at, '${kini}'), updated_at = '${kini}' WHERE id = '${nomor}' AND status IN ('pending', 'paid');`,
];
const tautan = [];
for (const item of isi) {
  // Sama dengan aturan di functions/api/download.ts: 32 byte acak, base64url.
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest("hex");
  baris.push(
    `INSERT INTO downloads (id, order_id, product_slug, token_hash, max_downloads, download_count, expires_at, created_at) ` +
      `VALUES ('${randomUUID()}', '${nomor}', '${item.product_slug}', '${hash}', ${maks}, 0, '${batas}', '${kini}') ` +
      `ON CONFLICT (order_id, product_slug) DO UPDATE SET token_hash = excluded.token_hash, ` +
      `max_downloads = excluded.max_downloads, download_count = 0, expires_at = excluded.expires_at, ` +
      `created_at = excluded.created_at, last_downloaded_at = NULL;`,
  );
  tautan.push({ nama: item.product_name, token });
}

const folder = join(akar, ".wrangler", "tmp");
mkdirSync(folder, { recursive: true });
const file = join(folder, "tandai-lunas-dev.sql");
writeFileSync(file, baris.join("\n") + "\n");
d1({ file });

console.log(`\nPesanan ${nomor} ditandai paid (database laptop).`);
console.log(`Token berlaku sampai ${batas}, maksimal ${maks} unduhan.\n`);
for (const t of tautan) {
  console.log(`${t.nama}:`);
  console.log(`  halaman : http://localhost:8790/unduh/${t.token}`);
  console.log(
    `  langsung: http://localhost:8790/api/download?token=${t.token}`,
  );
}

// Mengunggah file template ke penyimpanan privat Workers KV (binding FILES).
//
//   npm run file:upload:local   → KV tiruan di laptop (.wrangler/)
//   npm run file:upload:remote  → KV online (butuh login Cloudflare)
//
// File diambil dari .wrangler/file-produk/<slug>.xlsx (folder yang tidak
// masuk git) dan disimpan dengan kunci templates/<slug>.xlsx.
// Sejak Milestone 13 isinya template ASLI, yang disalin ke folder itu dari
// luar repo (lihat skrip/penyimpanan/README.md). File CONTOH dari
// buat-file-contoh.mjs hanya untuk anggota yang tidak punya file asli.
// Batas KV: maksimal 25 MiB per file.

import { existsSync, readFileSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const tujuan = process.argv[2];
if (tujuan !== "--local" && tujuan !== "--remote") {
  console.error(
    "Pakai: node skrip/penyimpanan/unggah-file.mjs --local atau --remote",
  );
  process.exit(1);
}

const akar = join(dirname(fileURLToPath(import.meta.url)), "../..");
const produk = JSON.parse(
  readFileSync(join(akar, "src/data/products.json"), "utf8"),
);

let gagal = 0;
for (const p of produk.filter((x) => x.siapDijual)) {
  const file = join(akar, ".wrangler", "file-produk", `${p.slug}.xlsx`);
  if (!existsSync(file)) {
    console.error(`Tidak ada ${file}. Jalankan dulu: npm run file:contoh`);
    gagal++;
    continue;
  }
  if (statSync(file).size > 25 * 1024 * 1024) {
    console.error(`${file} lebih dari 25 MiB, batas Workers KV.`);
    gagal++;
    continue;
  }
  const hasil = spawnSync(
    "npx",
    [
      "wrangler",
      "kv",
      "key",
      "put",
      `templates/${p.slug}.xlsx`,
      "--binding=FILES",
      `--path="${file}"`,
      tujuan,
    ],
    { cwd: akar, stdio: "inherit", shell: true },
  );
  if (hasil.status !== 0) gagal++;
  else console.log(`Diunggah: templates/${p.slug}.xlsx`);
}
process.exit(gagal ? 1 : 0);

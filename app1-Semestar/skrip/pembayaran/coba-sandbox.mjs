// Percobaan SATU transaksi QRIS ke Sumopod SANDBOX (Milestone 10, Tahap 1).
//
//   npm run bayar:coba-sandbox
//
// Tujuannya melihat bentuk jawaban Sumopod yang asli, karena dokumentasi
// tidak menuliskan struktur lengkapnya (docs/sumopod-notes.md, "Belum jelas").
// Hasilnya dicatat di docs/sumopod-notes.md, bukan ditebak.
//
// - API key dibaca dari .dev.vars (SUMOPOD_API_KEY), file yang tidak masuk git.
//   Isi kunci TIDAK pernah dicetak; kalau kebetulan muncul di jawaban, diganti
//   tulisan [API KEY DISEMBUNYIKAN].
// - Alamat dikunci ke sandbox. Kunci Live (kalau tertukar) akan ditolak sandbox.
// - order_id memakai awalan UJI- supaya jelas bukan pesanan pembeli.
// - Jawaban lengkap juga disimpan di .wrangler/sumopod-coba/ (tidak masuk git).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";

const ALAMAT = "https://api-pay-sandbox.sumopod.com/api/v1/payments";
const akar = join(dirname(fileURLToPath(import.meta.url)), "../..");
const fileVars = join(akar, ".dev.vars");

/** Baca satu nilai dari .dev.vars (format NAMA=nilai, baris # diabaikan). */
function bacaVar(nama) {
  if (!existsSync(fileVars)) return "";
  for (const baris of readFileSync(fileVars, "utf8").split(/\r?\n/)) {
    const t = baris.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i > 0 && t.slice(0, i).trim() === nama) {
      return t
        .slice(i + 1)
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
  return "";
}

const kunci = bacaVar("SUMOPOD_API_KEY");
if (!kunci) {
  console.error(
    "SUMOPOD_API_KEY belum ada di .dev.vars. Tambahkan baris SUMOPOD_API_KEY=<kunci sandbox>, simpan, lalu jalankan lagi.",
  );
  process.exit(1);
}

const sembunyikan = (teks) => teks.split(kunci).join("[API KEY DISEMBUNYIKAN]");

const orderId = "UJI-M10-" + randomBytes(6).toString("hex").toUpperCase();
const isi = {
  order_id: orderId,
  amount: 15000,
  currency: "IDR",
  payment_method_type_code: "QRIS",
  expires_in_hours: 24,
};

console.log("Mengirim ke", ALAMAT);
console.log("Isi kiriman:", JSON.stringify(isi, null, 2));

let res;
try {
  res = await fetch(ALAMAT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Api-Key": kunci,
    },
    body: JSON.stringify(isi),
  });
} catch (e) {
  console.error("Gagal terhubung ke Sumopod:", e?.message ?? e);
  process.exit(1);
}

const teks = sembunyikan(await res.text());
const header = Object.fromEntries(
  [...res.headers].filter(([n]) => !/cookie/i.test(n)),
);

console.log("\nStatus HTTP:", res.status, res.statusText);
console.log("Header jawaban:", JSON.stringify(header, null, 2));
let tampil = teks;
try {
  tampil = JSON.stringify(JSON.parse(teks), null, 2);
} catch {
  // bukan JSON; tampilkan apa adanya
}
console.log("Isi jawaban:\n" + tampil);

const folder = join(akar, ".wrangler", "sumopod-coba");
mkdirSync(folder, { recursive: true });
const file = join(folder, `${orderId}.json`);
writeFileSync(
  file,
  JSON.stringify(
    {
      waktu: new Date().toISOString(),
      kiriman: isi,
      status: res.status,
      header,
      jawaban: tampil,
    },
    null,
    2,
  ),
);
console.log("\nDisimpan di", file);

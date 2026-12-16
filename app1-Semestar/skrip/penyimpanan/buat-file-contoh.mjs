// Membuat file .xlsx CONTOH (bukan template asli) untuk menguji unduhan di
// Milestone 9. Template asli dibuat di Milestone 13 dan TIDAK ada di repo
// (lihat skrip/penyimpanan/README.md).
//
//   npm run file:contoh             → hanya membuat file yang belum ada
//   npm run file:contoh -- --timpa  → menimpa file yang sudah ada
//
// Tanpa --timpa, file yang sudah ada (misalnya template asli) dilewati,
// supaya template asli tidak tertimpa file contoh tanpa sengaja.
//
// Hasilnya ditulis ke .wrangler/file-produk/<slug>.xlsx. Folder .wrangler/
// sudah di-.gitignore, jadi file produk tidak pernah ikut ter-push.
// Tanpa paket tambahan: file .xlsx sebenarnya arsip ZIP berisi beberapa
// file XML, dan arsip itu dirakit di sini dengan modul bawaan Node.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { crc32 } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const akar = join(dirname(fileURLToPath(import.meta.url)), "../..");
const produk = JSON.parse(
  readFileSync(join(akar, "src/data/products.json"), "utf8"),
);
const folder = join(akar, ".wrangler", "file-produk");
mkdirSync(folder, { recursive: true });

const xml = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function isiXlsx(nama) {
  const baris = [
    `FILE CONTOH - ${nama}`,
    "Ini bukan template asli. File ini hanya untuk menguji unduhan Semestar.",
    "Template asli menyusul di Milestone 13.",
  ];
  const sel = baris
    .map(
      (t, i) =>
        `<row r="${i + 1}"><c r="A${i + 1}" t="inlineStr"><is><t>${xml(t)}</t></is></c></row>`,
    )
    .join("");
  return {
    "[Content_Types].xml":
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      "</Types>",
    "_rels/.rels":
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      "</Relationships>",
    "xl/workbook.xml":
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="CONTOH" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels":
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      "</Relationships>",
    "xl/worksheets/sheet1.xml":
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      `<sheetData>${sel}</sheetData></worksheet>`,
  };
}

/** Arsip ZIP sederhana tanpa kompresi (metode "store"). */
function zip(berkas) {
  const lokal = [];
  const pusat = [];
  let posisi = 0;
  for (const [nama, teks] of Object.entries(berkas)) {
    const namaB = Buffer.from(nama, "utf8");
    const isi = Buffer.from(teks, "utf8");
    const crc = crc32(isi);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4); // versi
    h.writeUInt16LE(0x0800, 6); // nama UTF-8
    h.writeUInt16LE(0, 8); // store
    h.writeUInt32LE(0, 10); // waktu dan tanggal
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(isi.length, 18);
    h.writeUInt32LE(isi.length, 22);
    h.writeUInt16LE(namaB.length, 26);
    h.writeUInt16LE(0, 28);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(0x0800, 8);
    c.writeUInt16LE(0, 10);
    c.writeUInt32LE(0, 12);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(isi.length, 20);
    c.writeUInt32LE(isi.length, 24);
    c.writeUInt16LE(namaB.length, 28);
    c.writeUInt32LE(posisi, 42);
    lokal.push(h, namaB, isi);
    pusat.push(c, namaB);
    posisi += h.length + namaB.length + isi.length;
  }
  const pusatB = Buffer.concat(pusat);
  const akhir = Buffer.alloc(22);
  akhir.writeUInt32LE(0x06054b50, 0);
  const jumlah = Object.keys(berkas).length;
  akhir.writeUInt16LE(jumlah, 8);
  akhir.writeUInt16LE(jumlah, 10);
  akhir.writeUInt32LE(pusatB.length, 12);
  akhir.writeUInt32LE(posisi, 16);
  return Buffer.concat([...lokal, pusatB, akhir]);
}

const timpa = process.argv.includes("--timpa");
for (const p of produk) {
  const file = join(folder, `${p.slug}.xlsx`);
  if (existsSync(file) && !timpa) {
    console.log(`Dilewati (sudah ada): ${file}`);
    continue;
  }
  writeFileSync(file, zip(isiXlsx(p.nama)));
  console.log(`Dibuat: ${file}`);
}

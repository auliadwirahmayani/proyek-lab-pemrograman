// Membuat gambar pratinjau Open Graph (Milestone 15).
//
// Gambar Open Graph = "foto sampul" yang muncul saat link Semestar dibagikan
// di WhatsApp, Telegram, atau media sosial. Ukuran standar 1200 × 630 px.
//
// Hasil (di folder public/og/, ikut di-commit karena bukan rahasia):
// - semestar.png       : gambar umum, dipakai semua halaman.
// - <slug>.png         : gambar per template (halaman /template/<slug>),
//                        memakai foto lembar sampul dari public/pratinjau/.
//
// Cara kerja: untuk setiap gambar, skrip menulis satu halaman HTML sementara
// (warna, font, dan logo Semestar), lalu Chrome/Edge tanpa jendela (headless)
// memotretnya. Tidak perlu memasang paket tambahan.
//
// Jalankan ulang setelah nama, ringkasan, harga, atau foto produk berubah:
//   npm run og:gambar

import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KELUAR = join(AKAR, "public", "og");
const LEBAR = 1200;
const TINGGI = 630;

const produk = JSON.parse(
  readFileSync(join(AKAR, "src/data/products.json"), "utf8"),
);

/** Cari Chrome atau Edge yang terpasang (Windows, macOS, Linux). */
function cariBrowser() {
  const calon = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  const ada = calon.find((p) => existsSync(p));
  if (!ada) {
    throw new Error(
      "Chrome/Edge tidak ditemukan. Isi CHROME_PATH dengan lokasi chrome.exe.",
    );
  }
  return ada;
}

const url = (p) => pathToFileURL(join(AKAR, p)).href;
const rupiah = (n) => "Rp " + n.toLocaleString("id-ID");
const aman = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

// Gaya bersama: warna dan font sama dengan src/styles/global.css.
const GAYA = `
@font-face { font-family: "Bricolage"; src: url("${url("node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2")}") format("woff2"); font-weight: 200 800; }
@font-face { font-family: "DM Sans"; src: url("${url("node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2")}") format("woff2"); font-weight: 100 1000; }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${LEBAR}px; height: ${TINGGI}px; overflow: hidden; }
body {
  background-color: #1e3fc7;
  /* Titik halftone seperti hero beranda (#5577F0 di atas kobalt). */
  background-image: radial-gradient(circle, #5577f0 3px, transparent 3.5px);
  background-size: 24px 24px;
  font-family: "DM Sans", sans-serif; color: #fff;
  padding: 64px 72px; display: flex; flex-direction: column;
}
.polos { background: #1e3fc7; padding: 40px 44px; margin: -40px -44px; }
h1 { font-family: "Bricolage", sans-serif; font-weight: 800; color: #ffcd1c; letter-spacing: -0.02em; }
.logo { height: 64px; display: block; }
.chip { display: inline-block; background: #ffcd1c; color: #111; font-weight: 700; font-size: 26px;
  padding: 10px 20px; border: 3px solid #111; box-shadow: 6px 6px 0 #111; }
.alamat { font-size: 24px; color: #dce3ff; font-weight: 500; }
`;

function htmlUmum() {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><style>${GAYA}
.isi { margin-top: auto; }
h1 { font-size: 76px; line-height: 1.05; max-width: 900px; }
p { font-size: 30px; color: #dce3ff; margin-top: 20px; max-width: 820px; }
.bawah { display: flex; align-items: center; justify-content: space-between; margin-top: 40px; }
.tara { position: absolute; right: 64px; top: 56px; width: 190px; }
</style></head><body>
<div class="polos" style="align-self:flex-start"><img class="logo" src="${url("public/brand/logo-horizontal-putih.svg")}" alt=""></div>
<img class="tara" src="${url("public/brand/logo-mark.svg")}" alt="">
<div class="isi polos" style="align-self:flex-start">
  <h1>Kuliah lebih teratur, mulai dari satu template.</h1>
  <p>Template spreadsheet untuk tugas, nilai, dan uang saku mahasiswa.</p>
  <div class="bawah"><span class="chip">${rupiah(15000)} · Bayar QRIS · Tanpa akun</span></div>
</div>
<div style="margin-top:28px" class="alamat">semestar.pages.dev</div>
</body></html>`;
}

function htmlProduk(p) {
  const foto = url(`public/pratinjau/${p.slug}-${p.sampul}.webp`);
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><style>${GAYA}
body { flex-direction: row; gap: 56px; align-items: stretch; }
.kiri { width: 470px; display: flex; flex-direction: column; }
.kiri .polos { margin: -20px -24px; padding: 20px 24px; }
h1 { font-size: 92px; line-height: 1; margin-top: auto; }
p { font-size: 30px; line-height: 1.3; color: #dce3ff; margin-top: 18px; }
.harga { margin-top: 28px; }
.kanan { flex: 1; display: flex; align-items: center; }
.kartu { width: 100%; height: 440px; background: #fff; border: 4px solid #111; box-shadow: 12px 12px 0 #ffcd1c;
  overflow: hidden; }
.kartu img { width: 100%; height: 100%; object-fit: cover; object-position: left top; display: block; }
</style></head><body>
<div class="kiri">
  <div class="polos" style="align-self:flex-start"><img class="logo" style="height:52px" src="${url("public/brand/logo-horizontal-putih.svg")}" alt=""></div>
  <div class="polos" style="margin-top:auto">
    <h1>${aman(p.nama)}</h1>
    <p>${aman(p.ringkas)}</p>
    <div class="harga"><span class="chip">${rupiah(p.harga)} · Bayar QRIS</span></div>
  </div>
  <div class="alamat" style="margin-top:28px">semestar.pages.dev</div>
</div>
<div class="kanan"><div class="kartu"><img src="${foto}" alt=""></div></div>
</body></html>`;
}

function potret(browser, html, tujuan, sementara) {
  const file = join(sementara, "halaman.html");
  writeFileSync(file, html);
  execFileSync(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--allow-file-access-from-files",
      `--user-data-dir=${join(sementara, "profil")}`,
      `--window-size=${LEBAR},${TINGGI}`,
      "--virtual-time-budget=3000",
      `--screenshot=${tujuan}`,
      pathToFileURL(file).href,
    ],
    { stdio: "ignore" },
  );
  if (!existsSync(tujuan)) throw new Error(`Gagal membuat ${tujuan}`);
  console.log("dibuat:", tujuan.replace(AKAR, "").replaceAll("\\", "/"));
}

const browser = cariBrowser();
mkdirSync(KELUAR, { recursive: true });
const sementara = mkdtempSync(join(tmpdir(), "semestar-og-"));
try {
  potret(browser, htmlUmum(), join(KELUAR, "semestar.png"), sementara);
  for (const p of produk) {
    potret(browser, htmlProduk(p), join(KELUAR, `${p.slug}.png`), sementara);
  }
} finally {
  rmSync(sementara, { recursive: true, force: true });
}

// Audit rahasia (Milestone 14): mencari "kunci yang tertinggal" di repo.
//
//   npm run cek:rahasia
//
// Repo kelompok ini PUBLIK. Rahasia yang pernah ter-commit tetap bisa dibaca
// siapa pun di riwayat git, walaupun file-nya sudah dihapus. Jadi skrip ini
// memeriksa dua tempat, khusus folder app1 (app1-Semestar, dulu app1-Studora):
//   1. File sekarang (yang dilacak git dan yang baru, kecuali yang di-.gitignore).
//   2. SELURUH riwayat git (setiap perubahan di setiap commit, semua branch).
//
// Yang dicari:
//   A. Pola kunci yang dikenal (Brevo, token/secret webhook Sumopod/Svix,
//      kunci rahasia Turnstile, kunci privat, token Cloudflare).
//   B. Isi asli .dev.vars: setiap nilai rahasia di .dev.vars (nama berisi
//      KEY/TOKEN/SECRET) dicari apa adanya. Nilainya TIDAK pernah dicetak.
//   C. File yang tidak boleh pernah masuk git (.dev.vars, .env, file template
//      .xlsx/.xls/.ods, kunci .pem/.key).
//   D. Semua alamat email yang muncul, supaya bisa dicek tidak ada email
//      pribadi. Email yang memang publik ada di daftar IZIN_EMAIL.
//
// Hasil yang ditemukan dicetak dengan nilai disamarkan (hanya beberapa huruf
// awal). Keluar dengan kode 1 bila ada temuan A, B, atau C.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const akar = join(dirname(fileURLToPath(import.meta.url)), "../..");

/** Pola kunci yang dikenal. Contoh yang memang publik ada di IZIN_NILAI. */
const POLA = [
  ["Kunci API Brevo", /xkeysib-[a-f0-9]{20,}[A-Za-z0-9-]*/g],
  ["Kunci SMTP Brevo", /xsmtpsib-[a-f0-9]{20,}[A-Za-z0-9-]*/g],
  ["Token webhook Sumopod", /whtok_[A-Za-z0-9_]{8,}/g],
  ["Secret Svix", /whsec_[A-Za-z0-9+/=]{16,}/g],
  // Kunci SITUS Turnstile (0x4AAAAAAA + sekitar 14 huruf) publik; kunci
  // RAHASIA-nya lebih panjang.
  ["Kunci rahasia Turnstile", /0x4[A-Za-z0-9_-]{28,}/g],
  ["Kunci privat", /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  [
    "Rahasia ditulis langsung",
    /(?:api[_-]?key|secret|password|passwd|token)["']?\s*[:=]\s*["'][A-Za-z0-9_\-+/=.]{20,}["']/gi,
  ],
  ["Token Cloudflare di variabel", /CLOUDFLARE_API_TOKEN\s*=\s*\S{20,}/g],
];

/** Nilai yang cocok pola tetapi memang boleh publik. */
const IZIN_NILAI = new Set([
  // Token webhook tiruan untuk uji di laptop (functions/lib/payments/mock.ts);
  // hanya diterima di localhost/127.0.0.1.
  "whtok_tiruan_semestar_lokal",
  // Token PALSU di skrip/keamanan/uji-webhook.mjs untuk menguji webhook palsu ditolak.
  "whtok_palsu_dari_penyerang_123",
]);

/** Kunci uji resmi Cloudflare Turnstile (publik di dokumentasi Cloudflare). */
const KUNCI_UJI_TURNSTILE = /^[123]x0{20,}[A-Z]{2}$/;

/** Email yang memang publik. */
const IZIN_EMAIL = new Set([
  "semestar26@gmail.com", // email toko (src/data/toko.ts)
]);
const POLA_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
/** Domain contoh atau domain teknis, bukan alamat orang sungguhan. */
const DOMAIN_CONTOH =
  /@(example\.(com|org|net)|contoh\.(com|id)|test|localhost|users\.noreply\.github\.com|anthropic\.com|sumopod\.com|brevo\.com|cloudflare\.com)$/i;

/** File yang tidak boleh pernah masuk git. */
const FILE_TERLARANG =
  /(^|\/)(\.dev\.vars|\.env(\.[^/]*)?)$|\.(xlsx|xls|ods|pem|key|p12)$/i;

function git(arg) {
  return execFileSync("git", arg, {
    cwd: akar,
    encoding: "utf8",
    maxBuffer: 512 * 1024 * 1024,
  });
}

function samarkan(nilai) {
  return nilai.length <= 8
    ? "***"
    : `${nilai.slice(0, 6)}… (${nilai.length} huruf)`;
}

// --- B. Nilai rahasia dari .dev.vars (tidak pernah dicetak) ---
const rahasiaLokal = [];
const fileVars = join(akar, ".dev.vars");
if (existsSync(fileVars)) {
  for (const baris of readFileSync(fileVars, "utf8").split(/\r?\n/)) {
    const m = baris.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\r\n]*)"?\s*$/);
    if (!m) continue;
    const [, nama, nilai] = m;
    if (!/KEY|TOKEN|SECRET/.test(nama)) continue;
    if (nilai.length < 8 || KUNCI_UJI_TURNSTILE.test(nilai)) continue;
    rahasiaLokal.push({ nama, nilai });
  }
}

const temuan = [];
const emailLain = new Map();

function periksaTeks(teks, tempat) {
  for (const [jenis, pola] of POLA) {
    for (const m of teks.matchAll(pola)) {
      // Cocok persis, atau berisi nilai izin (misalnya token: "whtok_tiruan_...").
      if ([...IZIN_NILAI].some((izin) => m[0].includes(izin))) continue;
      temuan.push(`${tempat}: ${jenis}: ${samarkan(m[0])}`);
    }
  }
  for (const { nama, nilai } of rahasiaLokal) {
    if (teks.includes(nilai)) {
      temuan.push(`${tempat}: nilai ${nama} dari .dev.vars`);
    }
  }
  for (const m of teks.matchAll(POLA_EMAIL)) {
    const email = m[0].toLowerCase();
    if (IZIN_EMAIL.has(email) || DOMAIN_CONTOH.test(email)) continue;
    if (!emailLain.has(email)) emailLain.set(email, tempat);
  }
}

// --- 1. File sekarang ---
const daftarFile = git([
  "ls-files",
  "--cached",
  "--others",
  "--exclude-standard",
  "-z",
  "--",
  ".",
])
  .split("\0")
  .filter(Boolean);
let jumlahFile = 0;
for (const f of daftarFile) {
  if (FILE_TERLARANG.test(f)) temuan.push(`${f}: file terlarang ada di repo`);
  const jalur = join(akar, f);
  if (!existsSync(jalur)) continue;
  const isi = readFileSync(jalur);
  if (isi.includes(0)) continue; // file biner (gambar, font)
  // Skrip ini sendiri berisi pola, bukan rahasia.
  if (f === "skrip/keamanan/cek-rahasia.mjs") continue;
  jumlahFile++;
  periksaTeks(isi.toString("utf8"), f);
}

// --- 2. Seluruh riwayat git ---
// Folder ini dulu bernama app1-Studora dan skrip-skrip dulu ada di akar folder
// (diganti nama/dipindah 16 Desember 2026); riwayat lama ikut diperiksa.
const JALUR_RIWAYAT = [".", ":(top)app1-Studora"];
const jumlahCommit = git([
  "rev-list",
  "--all",
  "--count",
  "--",
  ...JALUR_RIWAYAT,
]).trim();
// Nama file yang pernah ada di commit mana pun (termasuk yang sudah dihapus).
for (const f of new Set(
  git(["log", "--all", "--name-only", "--format=", "--", ...JALUR_RIWAYAT])
    .split(/\r?\n/)
    .filter(Boolean),
)) {
  if (FILE_TERLARANG.test(f)) {
    temuan.push(`riwayat git: file terlarang pernah di-commit: ${f}`);
  }
}
// Isi setiap perubahan; hanya baris yang ditambahkan ("+") yang diperiksa,
// karena baris yang dihapus pasti pernah ditambahkan di commit lebih awal.
const riwayat = git([
  "log",
  "--all",
  "-p",
  "--no-color",
  "--no-ext-diff",
  "--format=@@COMMIT %h",
  "--",
  ...JALUR_RIWAYAT,
  // Skrip ini sendiri (di lokasi mana pun, dulu dan sekarang) berisi pola.
  ":(exclude,glob)**/cek-rahasia.mjs",
]);
let commit = "?";
let file = "?";
let jumlahBaris = 0;
for (const baris of riwayat.split("\n")) {
  if (baris.startsWith("@@COMMIT ")) commit = baris.slice(9).trim();
  else if (baris.startsWith("+++ ")) file = baris.slice(4).replace(/^b\//, "");
  else if (baris.startsWith("+") && !baris.startsWith("+++")) {
    jumlahBaris++;
    periksaTeks(baris.slice(1), `riwayat ${commit} ${file}`);
  }
}

// --- Laporan ---
console.log("Audit rahasia app1-Semestar (dulu app1-Studora)");
console.log(`- File sekarang diperiksa: ${jumlahFile} file teks`);
console.log(
  `- Riwayat git: ${jumlahCommit} commit, ${jumlahBaris} baris tambahan`,
);
console.log(
  `- Nilai rahasia dari .dev.vars yang dicari: ${rahasiaLokal.length} (${rahasiaLokal.map((r) => r.nama).join(", ") || "tidak ada .dev.vars"})`,
);
if (emailLain.size > 0) {
  console.log("\nEmail lain yang muncul (periksa: bukan email pribadi?):");
  for (const [email, tempat] of emailLain)
    console.log(`  ${email}  (${tempat})`);
} else {
  console.log("- Email: hanya email toko dan alamat contoh.");
}
if (temuan.length > 0) {
  console.log(`\nTEMUAN (${temuan.length}):`);
  for (const t of temuan) console.log(`  ${t}`);
  console.log(
    "\nRahasia yang pernah ter-commit harus DIGANTI (rotate) di dashboard layanannya;",
  );
  console.log("menghapusnya dari file saja tidak cukup.");
  process.exit(1);
}
console.log("\nLULUS: tidak ada rahasia di file sekarang maupun riwayat git.");

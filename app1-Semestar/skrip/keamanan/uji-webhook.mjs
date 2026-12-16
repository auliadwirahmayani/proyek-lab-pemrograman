// Uji alur pembayaran dan keamanan di LAPTOP (Milestone 14).
//
//   1. Jalankan server lokal tanpa kirim email sungguhan, misalnya:
//      npx wrangler pages dev --port 8790 --binding EMAIL_PROVIDER=tiruan
//   2. Di terminal lain:
//      npm run uji:webhook                      (penyedia tiruan, bawaan .dev.vars)
//      npm run uji:webhook -- --token dev-vars  (server dijalankan dengan
//                                               --binding PAYMENT_PROVIDER=sumopod;
//                                               token webhook asli dibaca dari
//                                               .dev.vars dan TIDAK dicetak)
//
// Ibarat latihan kebakaran: skrip ini berpura-pura menjadi pembeli dan
// Sumopod, lalu mengirim surat webhook sungguhan (sukses, gagal, kedaluwarsa,
// ganda, palsu) ke server lokal dan memeriksa database lokal setelahnya.
// Setiap skenario dicetak LULUS atau GAGAL. Hasilnya dicatat di docs/testing.md.
//
// Hanya untuk laptop: alamat selain localhost/127.0.0.1 ditolak, dan database
// yang dibaca/diubah selalu database lokal (--local). Pesanan uji memakai
// email uji-m14@example.com.

import { spawnSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const akar = join(dirname(fileURLToPath(import.meta.url)), "../..");
const argumen = process.argv.slice(2);
const pakaiTokenAsli =
  argumen.includes("--token") &&
  argumen[argumen.indexOf("--token") + 1] === "dev-vars";
const BASE = (
  argumen.find((a) => a.startsWith("http")) ?? "http://127.0.0.1:8790"
).replace(/\/$/, "");
if (!["localhost", "127.0.0.1"].includes(new URL(BASE).hostname)) {
  console.error("Ditolak: skrip ini hanya untuk server di laptop.");
  process.exit(1);
}

function tokenWebhook() {
  if (!pakaiTokenAsli) return "whtok_tiruan_semestar_lokal";
  const baris = readFileSync(join(akar, ".dev.vars"), "utf8")
    .split(/\r?\n/)
    .find((b) => b.startsWith("SUMOPOD_WEBHOOK_TOKEN="));
  const nilai = baris?.slice("SUMOPOD_WEBHOOK_TOKEN=".length).trim();
  if (!nilai) {
    console.error("SUMOPOD_WEBHOOK_TOKEN tidak ada di .dev.vars.");
    process.exit(1);
  }
  return nilai.replace(/^"|"$/g, "");
}
const TOKEN = tokenWebhook();
// Dengan token asli, server memakai Sumopod sandbox sungguhan: setiap checkout
// membuat transaksi sandbox. Supaya tidak menumpuk, hanya skenario yang
// menguji pemeriksaan token asli yang dijalankan (S1, S2a, S5, S6, S9, S11, S12).
const lengkap = !pakaiTokenAsli;
// Token Turnstile apa pun diterima kunci rahasia UJI di .dev.vars.
const TOKEN_TURNSTILE = "XXXX.DUMMY.TOKEN.XXXX";
const EMAIL_UJI = "uji-m14@example.com";

// ---------- alat bantu ----------
// Server lokal menutup koneksi yang lama menganggur (misalnya selama skrip
// menunggu wrangler d1 execute), sehingga fetch berikutnya bisa ECONNRESET.
// Permintaan yang putus sebelum sampai dicoba sekali lagi.
async function ambil(url, init) {
  try {
    return await fetch(url, init);
  } catch (e) {
    if (e?.cause?.code !== "ECONNRESET") throw e;
    return await fetch(url, init);
  }
}

function d1(sql) {
  const hasil = spawnSync(
    "npx",
    [
      "wrangler",
      "d1",
      "execute",
      "semestar-db",
      "--local",
      "--json",
      `--command="${sql.replace(/"/g, '\\"')}"`,
    ],
    { cwd: akar, shell: true, encoding: "utf8" },
  );
  if (hasil.status !== 0) {
    throw new Error(`D1 lokal gagal: ${hasil.stderr || hasil.stdout}`);
  }
  return JSON.parse(hasil.stdout)[0].results;
}

async function buatPesanan(produk, tambahan = {}) {
  const res = await ambil(`${BASE}/api/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nama: "Uji M14",
      email: EMAIL_UJI,
      setujuRefund: true,
      produk,
      turnstileToken: TOKEN_TURNSTILE,
      ...tambahan,
    }),
  });
  return { status: res.status, isi: await res.json() };
}

function infoPesanan(nomor) {
  const [o] = d1(
    `SELECT id, status, total_amount, payment_id FROM orders WHERE id = '${nomor}'`,
  );
  const [d] = d1(
    `SELECT COUNT(*) AS n FROM downloads WHERE order_id = '${nomor}'`,
  );
  return { ...o, jumlahToken: d.n };
}

async function webhook(jenis, data, { token = TOKEN, mentah } = {}) {
  const headers = {
    "Content-Type": "application/json",
    "svix-id": `msg_uji_${randomUUID()}`,
  };
  if (token !== null) headers["X-Webhook-Token"] = token;
  const res = await ambil(`${BASE}/api/webhooks/sumopod`, {
    method: "POST",
    headers,
    body: mentah ?? JSON.stringify({ event_type: jenis, data }),
  });
  let isi = {};
  try {
    isi = await res.json();
  } catch {
    /* balasan bukan JSON */
  }
  return { status: res.status, hasil: isi.hasil ?? isi.pesan };
}

function dataBayar(p, ubah = {}) {
  return {
    order_id: p.id,
    payment_id: p.payment_id,
    amount: p.total_amount,
    status: "completed",
    ...ubah,
  };
}

const hasilUji = [];
function periksa(nama, lulus, rincian) {
  hasilUji.push({ nama, lulus });
  console.log(`${lulus ? "LULUS" : "GAGAL"}  ${nama}  →  ${rincian}`);
}

// ---------- skenario ----------
console.log(
  `Uji alur pembayaran di ${BASE} (token webhook: ${pakaiTokenAsli ? "asli dari .dev.vars" : "tiruan"})\n`,
);
// Mulai dari nol: hapus catatan pembatas percobaan lokal.
d1(`DELETE FROM rate_limits WHERE kunci LIKE 'pesan:%' OR kunci LIKE 'cek:%'`);
let jumlahPesanan = 0;
async function pesananBaru(produk = ["taskflow"]) {
  const r = await buatPesanan(produk);
  jumlahPesanan++;
  if (r.status !== 201)
    throw new Error(`Checkout gagal: ${r.status} ${JSON.stringify(r.isi)}`);
  return infoPesanan(r.isi.nomorPesanan);
}

// 1. Sukses.
const p1 = await pesananBaru(["taskflow", "gradeflow"]);
{
  const w = await webhook("payment.completed", dataBayar(p1));
  const s = infoPesanan(p1.id);
  periksa(
    "S1 sukses: kabar lunas asli",
    w.status === 200 && s.status === "paid" && s.jumlahToken === 2,
    `${w.status} ${w.hasil}; status ${s.status}; token ${s.jumlahToken}`,
  );
}
// 2a. Webhook ganda berurutan.
{
  const w = await webhook("payment.completed", dataBayar(p1));
  const s = infoPesanan(p1.id);
  periksa(
    "S2a webhook lunas dikirim ulang",
    w.status === 200 && w.hasil === "sudah-lunas" && s.jumlahToken === 2,
    `${w.status} ${w.hasil}; token tetap ${s.jumlahToken}`,
  );
}
// 2b. Webhook ganda bersamaan (5 surat lunas sekaligus).
if (lengkap) {
  const p = await pesananBaru(["moneyflow"]);
  const semua = await Promise.all(
    Array.from({ length: 5 }, () => webhook("payment.completed", dataBayar(p))),
  );
  const s = infoPesanan(p.id);
  const lunas = semua.filter((w) =>
    String(w.hasil).startsWith("lunas-token"),
  ).length;
  periksa(
    "S2b 5 webhook lunas bersamaan",
    semua.every((w) => w.status === 200) && lunas === 1 && s.jumlahToken === 1,
    `hasil: ${semua.map((w) => w.hasil).join(", ")}; token ${s.jumlahToken}`,
  );
}
// 3. Gagal, lalu (tetap) lunas bila uang ternyata masuk.
if (lengkap) {
  const p = await pesananBaru();
  const w = await webhook("payment.failed", dataBayar(p, { status: "failed" }));
  const s = infoPesanan(p.id);
  periksa(
    "S3a gagal bayar",
    w.status === 200 &&
      w.hasil === "gagal" &&
      s.status === "failed" &&
      s.jumlahToken === 0,
    `${w.status} ${w.hasil}; status ${s.status}; token ${s.jumlahToken}`,
  );
  const w2 = await webhook("payment.completed", dataBayar(p));
  const s2 = infoPesanan(p.id);
  periksa(
    "S3b lunas datang setelah gagal",
    w2.status === 200 && s2.status === "paid" && s2.jumlahToken === 1,
    `${w2.status} ${w2.hasil}; status ${s2.status}`,
  );
}
// 4. Kedaluwarsa.
if (lengkap) {
  const p = await pesananBaru();
  const w = await webhook(
    "payment.expired",
    dataBayar(p, { status: "expired" }),
  );
  const s = infoPesanan(p.id);
  periksa(
    "S4 kedaluwarsa",
    w.status === 200 &&
      w.hasil === "kedaluwarsa" &&
      s.status === "expired" &&
      s.jumlahToken === 0,
    `${w.status} ${w.hasil}; status ${s.status}`,
  );
}
// 5. Status lunas tidak bisa diturunkan.
{
  const w = await webhook(
    "payment.failed",
    dataBayar(p1, { status: "failed" }),
  );
  const w2 = await webhook(
    "payment.expired",
    dataBayar(p1, { status: "expired" }),
  );
  const s = infoPesanan(p1.id);
  periksa(
    "S5 gagal/kedaluwarsa setelah lunas diabaikan",
    w.status === 200 && w2.status === 200 && s.status === "paid",
    `${w.hasil}, ${w2.hasil}; status tetap ${s.status}`,
  );
}
// 6. Webhook palsu.
{
  const p = await pesananBaru();
  const tanpa = await webhook("payment.completed", dataBayar(p), {
    token: null,
  });
  const salah = await webhook("payment.completed", dataBayar(p), {
    token: "whtok_palsu_dari_penyerang_123",
  });
  const tiruanDiAsli = pakaiTokenAsli
    ? await webhook("payment.completed", dataBayar(p), {
        token: "whtok_tiruan_semestar_lokal",
      })
    : null;
  const nominal = await webhook(
    "payment.completed",
    dataBayar(p, { amount: p.total_amount - 14_000 }),
  );
  const idLain = await webhook(
    "payment.completed",
    dataBayar(p, { payment_id: `palsu-${randomUUID()}` }),
  );
  const s = infoPesanan(p.id);
  periksa(
    "S6a tanpa token webhook",
    tanpa.status === 401,
    `${tanpa.status} ${tanpa.hasil}`,
  );
  periksa(
    "S6b token webhook salah",
    salah.status === 401,
    `${salah.status} ${salah.hasil}`,
  );
  if (tiruanDiAsli) {
    periksa(
      "S6c token tiruan ditolak saat penyedia Sumopod",
      tiruanDiAsli.status === 401,
      `${tiruanDiAsli.status} ${tiruanDiAsli.hasil}`,
    );
  }
  periksa(
    "S6d token benar, nominal diubah (Rp 1.000)",
    nominal.status === 409,
    `${nominal.status} ${nominal.hasil}`,
  );
  periksa(
    "S6e token benar, payment_id lain",
    idLain.status === 409,
    `${idLain.status} ${idLain.hasil}`,
  );
  periksa(
    "S6f pesanan tetap pending tanpa token unduhan",
    s.status === "pending" && s.jumlahToken === 0,
    `status ${s.status}; token ${s.jumlahToken}`,
  );
  const asing = await webhook("payment.completed", {
    order_id: "SMT-BUKANPESANANTOKO00",
    payment_id: "x",
    amount: 15000,
  });
  periksa(
    "S6g pesanan tidak dikenal diabaikan",
    asing.status === 200 && asing.hasil === "diabaikan",
    `${asing.status} ${asing.hasil}`,
  );
  const rusak = await webhook("", null, { mentah: "{bukan json" });
  periksa(
    "S6h isi bukan JSON",
    rusak.status === 400,
    `${rusak.status} ${rusak.hasil}`,
  );
  const besar = await webhook("", null, { mentah: "x".repeat(70_000) });
  periksa(
    "S6i isi terlalu besar",
    besar.status === 413,
    `${besar.status} ${besar.hasil}`,
  );
}
// 7. Klik ganda di tombol Bayar (dua permintaan bersamaan).
if (lengkap) {
  const [a, b] = await Promise.all([
    buatPesanan(["taskflow"]),
    buatPesanan(["taskflow"]),
  ]);
  jumlahPesanan += 2;
  periksa(
    "S7 dua checkout bersamaan",
    a.status === 201 &&
      b.status === 201 &&
      a.isi.nomorPesanan !== b.isi.nomorPesanan,
    `${a.status}/${b.status}, nomor berbeda; pembeli hanya membayar yang dibuka (tombol dikunci di browser)`,
  );
}
// 8. Harga diubah dari browser.
if (lengkap) {
  const r = await buatPesanan(["taskflow", "moneyflow"], {
    total: 1,
    harga: 1,
    total_amount: 1,
  });
  jumlahPesanan++;
  periksa(
    "S8 harga palsu dari browser diabaikan",
    r.status === 201 && r.isi.total === 30_000,
    `${r.status}; total dari server Rp ${r.isi.total}`,
  );
}
// 9. Unduhan: token dibuat langsung di database lokal (token asli hanya ada di email).
{
  const token = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(token).digest("hex");
  d1(
    `UPDATE downloads SET token_hash = '${hash}', max_downloads = 2, download_count = 0 WHERE order_id = '${p1.id}' AND product_slug = 'taskflow'`,
  );
  const unduh = () => ambil(`${BASE}/api/download?token=${token}`);
  const cek = await ambil(`${BASE}/api/download?token=${token}&cek=1`);
  const u1 = await unduh();
  const u2 = await unduh();
  const u3 = await unduh();
  const jenis = u1.headers.get("Content-Type") ?? "";
  periksa(
    "S9a unduh 2 kali lalu batas habis",
    cek.status === 200 &&
      u1.status === 200 &&
      u2.status === 200 &&
      u3.status === 403 &&
      jenis.includes("spreadsheet"),
    `cek ${cek.status}, unduh ${u1.status}/${u2.status}/${u3.status}`,
  );
  // Klik ganda unduh: sisa 1, lima permintaan bersamaan.
  d1(`UPDATE downloads SET max_downloads = 3 WHERE token_hash = '${hash}'`);
  const bersama = await Promise.all(Array.from({ length: 5 }, unduh));
  const berhasil = bersama.filter((r) => r.status === 200).length;
  periksa(
    "S9b 5 unduhan bersamaan saat sisa 1",
    berhasil === 1,
    `${bersama.map((r) => r.status).join(", ")}`,
  );
  d1(
    `UPDATE downloads SET max_downloads = 5, expires_at = '2000-01-01T00:00:00.000Z' WHERE token_hash = '${hash}'`,
  );
  const lewat = await unduh();
  periksa("S9c token kedaluwarsa", lewat.status === 410, `${lewat.status}`);
  const ngawur = await ambil(`${BASE}/api/download?token=${"A".repeat(43)}`);
  periksa("S9d token tebakan", ngawur.status === 404, `${ngawur.status}`);
}
// 10. Pembatas checkout: 10 pesanan per 15 menit per IP.
if (lengkap) {
  let ke = jumlahPesanan;
  let status429 = 0;
  while (ke < 12) {
    const r = await buatPesanan(["taskflow"]);
    ke++;
    if (r.status === 429) {
      status429 = ke;
      break;
    }
  }
  periksa(
    "S10 checkout ke-11 dalam 15 menit ditolak",
    status429 === 11,
    status429 ? `429 pada pesanan ke-${status429}` : "tidak pernah 429",
  );
}
// 11. Pembatas cek pesanan: 10 percobaan per 15 menit per IP.
{
  let pertama429 = 0;
  for (let i = 1; i <= 11; i++) {
    const res = await ambil(`${BASE}/api/orders/lookup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: EMAIL_UJI,
        nomor: "SMT-0000000000000000000A",
        turnstileToken: TOKEN_TURNSTILE,
      }),
    });
    if (res.status === 429) {
      pertama429 = i;
      break;
    }
  }
  periksa(
    "S11 cek pesanan ke-11 dalam 15 menit ditolak",
    pertama429 === 11,
    pertama429 ? `429 pada percobaan ke-${pertama429}` : "tidak pernah 429",
  );
}
// 12. Header keamanan.
{
  const halaman = await ambil(`${BASE}/`);
  const unduh = await ambil(`${BASE}/unduh/${"A".repeat(43)}`);
  const api = await ambil(`${BASE}/api/health`);
  const csp = halaman.headers.get("Content-Security-Policy") ?? "";
  periksa(
    "S12a header halaman",
    csp.includes("frame-ancestors 'none'") &&
      !csp.includes("unsafe-inline") &&
      halaman.headers.get("X-Content-Type-Options") === "nosniff",
    `CSP ${csp ? "ada" : "TIDAK ADA"}, X-Frame-Options ${halaman.headers.get("X-Frame-Options")}`,
  );
  periksa(
    "S12b /unduh/<token> tanpa referrer",
    unduh.headers.get("Referrer-Policy") === "no-referrer" &&
      (unduh.headers.get("X-Robots-Tag") ?? "").includes("noindex"),
    `Referrer-Policy ${unduh.headers.get("Referrer-Policy")}, X-Robots-Tag ${unduh.headers.get("X-Robots-Tag")}`,
  );
  periksa(
    "S12c header /api/*",
    api.headers.get("X-Content-Type-Options") === "nosniff" &&
      api.headers.get("Cache-Control") === "no-store",
    `nosniff ${api.headers.get("X-Content-Type-Options")}, Cache-Control ${api.headers.get("Cache-Control")}`,
  );
}

const gagal = hasilUji.filter((h) => !h.lulus);
console.log(
  `\n${hasilUji.length - gagal.length} lulus, ${gagal.length} gagal.`,
);
process.exit(gagal.length ? 1 : 0);

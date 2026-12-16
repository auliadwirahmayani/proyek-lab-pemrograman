// POST /api/orders (Milestone 8): membuat pesanan baru berstatus "pending".
//
// Urutan pemeriksaan:
// 1. Isian diperiksa lagi dengan skema Zod yang sama dengan form checkout
//    (src/components/cart/skema-checkout.ts). Pemeriksaan di browser bisa
//    diakali, jadi server yang memutuskan. Kolom lain yang ikut dikirim
//    (misalnya "harga" atau "total") dibuang oleh Zod dan tidak pernah dibaca.
// 2. Token Turnstile diperiksa ke Cloudflare dengan kunci rahasia
//    TURNSTILE_SECRET_KEY (lokal: .dev.vars, online: secret Cloudflare).
// 3. Harga diambil dari tabel products di D1, lalu dijumlahkan di sini.
// 4. Nomor pesanan acak (sekitar 100 bit) dibuat, lalu pesanan dan isinya
//    disimpan sekaligus dalam satu batch (semua tersimpan atau tidak sama sekali).
//
// 5. (Milestone 10) Transaksi QRIS dibuat lewat penyedia pembayaran
//    (functions/lib/payments/), dengan order_id = nomor pesanan dan amount =
//    total dari database. payment_id dan alamat halaman bayar disimpan di
//    orders, lalu alamat halaman bayar dikirim ke browser sebagai linkBayar.
//    Kode di sini tidak tahu penyedianya Sumopod atau tiruan.
//
// 6. (Milestone 14) Pembatas percobaan: maksimal 10 pesanan per 15 menit per
//    IP (IP disimpan sebagai hash; functions/lib/batas-percobaan.ts), dihitung
//    sebelum Turnstile, database produk, dan Sumopod. Tanpa ini orang iseng
//    bisa membuat ribuan pesanan "pending" dan transaksi sandbox/live palsu.
//
// Bila transaksi gagal dibuat, pesanan tetap "pending" tanpa payment_id dan
// pembeli diminta mencoba lagi (pesanan baru). Pesanan itu kedaluwarsa sendiri.
// Catatan M11: bila Sumopod sempat membuat transaksi tetapi jawabannya tidak
// sampai (misalnya batas waktu habis), webhook bisa datang untuk pesanan yang
// payment_id-nya kosong; cocokkan lewat order_id dan amount.

import { skemaCheckout } from "../../src/components/cart/skema-checkout";
import { pilihPenyedia, type EnvPembayaran } from "../lib/payments/pilih";
import { periksaTurnstile } from "../lib/turnstile";
import { bolehMencoba, ipPengunjung, sidikJari } from "../lib/batas-percobaan";

interface Env extends EnvPembayaran {
  DB: D1Database;
  TURNSTILE_SECRET_KEY?: string;
}

interface BarisProduk {
  slug: string;
  name: string;
  price: number;
}

/** Batas bayar QRIS Sumopod: 24 jam, maksimum (docs/sumopod-notes.md). */
const MASA_BAYAR_JAM = 24;
const MASA_BAYAR_MS = MASA_BAYAR_JAM * 60 * 60 * 1000;
/** Isian checkout kecil; kiriman yang jauh lebih besar pasti bukan dari form. */
const UKURAN_MAKS = 10_000;
/** Pembatas checkout (Milestone 14): pesanan per IP dalam satu jendela waktu. */
const BATAS_PESANAN = 10;
const JENDELA_PESANAN_MS = 15 * 60 * 1000;

function balas(status: number, isi: unknown) {
  return Response.json(isi, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function galat(status: number, pesan: string, kolom?: Record<string, string>) {
  return balas(status, { ok: false, pesan, ...(kolom ? { kolom } : {}) });
}

// Huruf Crockford base32: tanpa I, L, O, U supaya tidak tertukar saat dibaca.
const HURUF = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Nomor pesanan seperti SMT-7K3Q9XWD2MPAR8TB4FHN (20 huruf acak = 100 bit). */
function buatNomorPesanan(): string {
  const acak = crypto.getRandomValues(new Uint8Array(20));
  // 256 habis dibagi 32, jadi setiap huruf punya peluang yang sama.
  return "SMT-" + Array.from(acak, (b) => HURUF[b & 31]).join("");
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  // Hanya JSON. Ini juga membuat browser di situs lain wajib "izin dulu"
  // (preflight CORS) yang tidak pernah kita jawab, jadi situs lain tidak bisa
  // diam-diam membuat pesanan lewat browser pengunjungnya.
  if (!request.headers.get("Content-Type")?.includes("application/json")) {
    return galat(415, "Kirim data dalam format JSON.");
  }
  const mentah = await request.text();
  if (mentah.length > UKURAN_MAKS) {
    return galat(413, "Data yang dikirim terlalu besar.");
  }
  let json: unknown;
  try {
    json = JSON.parse(mentah);
  } catch {
    return galat(400, "Data yang dikirim bukan JSON yang benar.");
  }

  // 1. Aturan isian yang sama dengan form checkout.
  const cek = skemaCheckout.safeParse(json);
  if (!cek.success) {
    const kolom: Record<string, string> = {};
    for (const masalah of cek.error.issues) {
      const n = String(masalah.path[0] ?? "umum");
      kolom[n] ??= masalah.message;
    }
    return galat(400, "Ada isian yang belum benar.", kolom);
  }
  const isian = cek.data;

  // Penyedia pembayaran disiapkan sebelum apa pun disimpan: bila pengaturannya
  // salah (misalnya API key belum dipasang), tidak ada pesanan yatim.
  const alamatSitus = new URL(request.url);
  let penyedia;
  try {
    penyedia = pilihPenyedia(env, alamatSitus);
  } catch (e) {
    console.error("Penyedia pembayaran tidak siap:", String(e));
    return galat(
      503,
      "Pembayaran sedang tidak bisa dipakai. Coba lagi nanti, ya.",
    );
  }

  // 6. Pembatas percobaan (dihitung sebelum Turnstile dan Sumopod).
  const bolehPesan = await bolehMencoba(
    env.DB,
    `pesan:${await sidikJari(ipPengunjung(request))}`,
    BATAS_PESANAN,
    JENDELA_PESANAN_MS,
  );
  if (!bolehPesan) {
    return galat(
      429,
      "Terlalu banyak pesanan dalam waktu singkat. Tunggu 15 menit, lalu coba lagi. Pesanan yang sudah dibuat bisa dicek di halaman Cek Pesanan.",
    );
  }

  // 2. Turnstile. Tanpa kunci rahasia, server menolak (tidak lolos diam-diam).
  if (!env.TURNSTILE_SECRET_KEY) {
    console.error("TURNSTILE_SECRET_KEY belum diatur");
    return galat(
      503,
      "Checkout sedang tidak bisa dipakai. Coba lagi nanti, ya.",
    );
  }
  const manusia = await periksaTurnstile(
    isian.turnstileToken,
    env.TURNSTILE_SECRET_KEY,
    request.headers.get("CF-Connecting-IP"),
  );
  if (!manusia) {
    return galat(403, "Pemeriksaan keamanan gagal.", {
      turnstileToken:
        "Pemeriksaan keamanan gagal atau kedaluwarsa. Tunggu sampai muncul tanda centang, lalu tekan Bayar lagi.",
    });
  }

  // 3. Harga resmi dari database, bukan dari browser.
  const tanda = isian.produk.map(() => "?").join(", ");
  const { results: daftar } = await env.DB.prepare(
    `SELECT slug, name, price FROM products WHERE is_active = 1 AND slug IN (${tanda})`,
  )
    .bind(...isian.produk)
    .all<BarisProduk>();
  if (daftar.length !== isian.produk.length) {
    return galat(409, "Ada template yang sedang tidak dijual.", {
      produk:
        "Ada template di keranjang yang sedang tidak dijual. Buka keranjang, lalu coba lagi.",
    });
  }
  // Urutkan sesuai keranjang supaya catatan pesanan sama dengan yang dilihat pembeli.
  daftar.sort(
    (a, b) => isian.produk.indexOf(a.slug) - isian.produk.indexOf(b.slug),
  );
  const total = daftar.reduce((jumlah, p) => jumlah + p.price, 0);

  // 4. Simpan pesanan + isinya dalam satu batch (transaksi).
  const sekarang = Date.now();
  const dibuat = new Date(sekarang).toISOString();
  const batasBayar = new Date(sekarang + MASA_BAYAR_MS).toISOString();
  let nomor = "";
  for (let percobaan = 0; percobaan < 3; percobaan++) {
    nomor = buatNomorPesanan();
    try {
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO orders (id, customer_name, customer_email, total_amount, status, created_at, expires_at, updated_at)
           VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`,
        ).bind(
          nomor,
          isian.nama,
          isian.email,
          total,
          dibuat,
          batasBayar,
          dibuat,
        ),
        ...daftar.map((p) =>
          env.DB.prepare(
            `INSERT INTO order_items (order_id, product_slug, product_name, unit_price)
             VALUES (?, ?, ?, ?)`,
          ).bind(nomor, p.slug, p.name, p.price),
        ),
      ]);
      break;
    } catch (e) {
      // Nomor kembar hampir mustahil (1 banding 2^100), tapi kalau terjadi, ulangi.
      const kembar = String(e).includes("UNIQUE constraint failed: orders.id");
      if (!kembar || percobaan === 2) {
        console.error("Gagal menyimpan pesanan", e);
        return galat(500, "Pesanan gagal disimpan. Coba lagi sebentar lagi.");
      }
    }
  }

  // 5. Buat transaksi QRIS di penyedia pembayaran.
  const halamanPesanan = `${alamatSitus.origin}/pesanan/${nomor}`;
  let bayar;
  try {
    bayar = await penyedia.createPayment({
      orderId: nomor,
      amount: total,
      expiresInHours: MASA_BAYAR_JAM,
      successUrl: halamanPesanan,
      cancelUrl: `${halamanPesanan}?batal=1`,
    });
  } catch (e) {
    console.error(
      `Transaksi ${penyedia.nama} gagal untuk ${nomor}:`,
      String(e),
    );
    return galat(
      502,
      "Halaman bayar QRIS gagal dibuka. Belum ada yang ditagih. Coba tekan Bayar lagi sebentar lagi, ya.",
    );
  }
  try {
    await env.DB.prepare(
      `UPDATE orders SET payment_id = ?, payment_url = ?, updated_at = ?
        WHERE id = ? AND payment_id IS NULL`,
    )
      .bind(bayar.paymentId, bayar.paymentUrl, new Date().toISOString(), nomor)
      .run();
  } catch (e) {
    // Transaksi sudah ada di penyedia; pembeli tetap boleh membayar. M11
    // mencocokkan webhook lewat order_id dan amount, bukan hanya payment_id.
    console.error(`Gagal menyimpan payment_id untuk ${nomor}:`, String(e));
  }

  return balas(201, {
    ok: true,
    nomorPesanan: nomor,
    linkBayar: bayar.paymentUrl,
    status: "pending",
    total,
    batasBayar,
    produk: daftar.map((p) => ({ slug: p.slug, nama: p.name, harga: p.price })),
  });
};

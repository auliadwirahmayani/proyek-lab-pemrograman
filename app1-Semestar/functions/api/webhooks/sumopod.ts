// POST /api/webhooks/sumopod (Milestone 11): kabar pembayaran dari Sumopod.
//
// Ibarat kotak surat toko: Sumopod mengirim "surat" setiap kali status
// pembayaran berubah (payment.completed, payment.failed, payment.expired).
// Status "paid" HANYA boleh datang dari sini, dan hanya dari surat yang
// terbukti asli. Halaman /pesanan/<nomor> tidak pernah mengubah status.
//
// Urutan pemeriksaan:
// 1. Keaslian: penyedia pembayaran memeriksa header X-Webhook-Token secara
//    waktu-konstan (functions/lib/payments/). Palsu → 401, tidak ada yang
//    berubah.
// 2. Isi: order_id, amount, dan jenis kabar harus terbaca.
// 3. Pesanan dicari lewat order_id (bukan hanya payment_id, karena payment_id
//    bisa kosong bila jawaban Sumopod tidak sampai saat checkout, lihat
//    orders.ts). amount harus sama persis dengan orders.total_amount, dan bila
//    pesanan sudah punya payment_id, harus sama dengan payment_id di surat.
// 4. Idempotensi: kabar lunas yang dikirim dua kali tidak membuat token kedua.
//    Status hanya berubah dari keadaan yang boleh (lihat ubahStatus), dan
//    baris downloads memakai ON CONFLICT(order_id, product_slug) DO NOTHING.
// 5. Setiap surat dicatat di payment_events (termasuk yang ditolak) dengan
//    hasilnya di kolom result.
// 6. (Milestone 12) Bila token baru terbit, email berisi link /unduh/<token>
//    dikirim ke pembeli (functions/lib/kirim-unduhan.ts). Pengiriman berjalan
//    lewat waitUntil, SETELAH balasan 200 untuk Sumopod, jadi email yang lambat
//    tidak membuat Sumopod menunggu. Email gagal tidak membatalkan lunas:
//    hasilnya dicatat di orders.email_error dan pembeli bisa menekan
//    "Kirim Ulang Email" di /pesanan/<nomor>.
//
// Balasan: 2xx = surat diterima (Sumopod berhenti mengirim ulang). Surat yang
// ditolak dibalas 4xx sehingga tampil gagal di tab Webhooks Sumopod dan bisa
// dikirim ulang dari sana setelah diperiksa. Sumopod meminta balasan dalam
// 10 detik; semua langkah di sini hanya beberapa perintah D1.
//
// Bentuk isi surat: dokumentasi Sumopod hanya menyebut kolom payment_id,
// order_id, amount, fee, net_amount, status, paid_at, settled_at, tanpa
// contoh lengkap. Surat tes asli dari dashboard (14 Desember 2026) berbentuk
// {"event_type": "payment.test", "data": {...}} dengan header svix-id
// (msg_...) dan X-Webhook-Token. bacaIsi() membaca jenis kabar dari
// "event_type" (juga "event"/"type" atau "status" sebagai cadangan) dan
// kolom pembayaran dari dalam "data" (atau dari akar JSON bila tanpa "data").

import { pilihPenyedia, type EnvPembayaran } from "../../lib/payments/pilih";
import {
  BATAS_UNDUHAN,
  MASA_TOKEN_MS,
  buatToken,
  hashToken,
} from "../../lib/token-unduhan";
import type { EnvEmail } from "../../lib/email";
import { kirimEmailUnduhan, type TokenBaru } from "../../lib/kirim-unduhan";

interface Env extends EnvPembayaran, EnvEmail {
  DB: D1Database;
}

interface BarisPesanan {
  id: string;
  total_amount: number;
  status: string;
  payment_id: string | null;
}

type Kabar = "completed" | "failed" | "expired";

interface IsiWebhook {
  kabar: Kabar | null;
  jenisAsli: string;
  orderId: string | null;
  paymentId: string | null;
  amount: number | null;
}

/** Surat webhook kecil; yang jauh lebih besar pasti bukan dari Sumopod. */
const UKURAN_MAKS = 64_000;
/** Surat yang tidak terbukti asli hanya dicatat sepotong, supaya tidak memenuhi database. */
const POTONGAN_PALSU = 2_000;

function balas(status: number, isi: Record<string, unknown>) {
  return Response.json(isi, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function teks(v: unknown): string | null {
  if (typeof v === "string" && v.trim()) return v.trim().slice(0, 200);
  return null;
}

function angka(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && /^\d+(\.\d+)?$/.test(v.trim())) {
    return Number(v.trim());
  }
  return null;
}

function kenaliKabar(jenis: string): Kabar | null {
  const j = jenis.toLowerCase().replace(/^payment[._]/, "");
  if (j === "completed") return "completed";
  if (j === "failed") return "failed";
  if (j === "expired") return "expired";
  return null;
}

/** Membaca isi surat tanpa menebak terlalu jauh; kolom yang tidak ada = null. */
function bacaIsi(json: unknown): IsiWebhook {
  const akar =
    json && typeof json === "object" ? (json as Record<string, unknown>) : {};
  const dalam =
    akar.data && typeof akar.data === "object"
      ? (akar.data as Record<string, unknown>)
      : akar;
  const jenis =
    teks(akar.event_type) ??
    teks(akar.event) ??
    teks(akar.type) ??
    teks(dalam.status) ??
    "";
  return {
    kabar: kenaliKabar(jenis),
    jenisAsli: jenis || "tidak-diketahui",
    orderId: teks(dalam.order_id),
    paymentId: teks(dalam.payment_id),
    amount: angka(dalam.amount),
  };
}

export const onRequestPost: PagesFunction<Env> = async ({
  request,
  env,
  waitUntil,
}) => {
  const mentah = await request.text();
  if (mentah.length > UKURAN_MAKS) {
    return balas(413, { ok: false, pesan: "Isi terlalu besar" });
  }
  const sekarang = new Date().toISOString();

  let json: unknown;
  try {
    json = JSON.parse(mentah);
  } catch {
    json = undefined;
  }
  const isi = bacaIsi(json);

  /** Mencatat surat ke payment_events. Gagal mencatat tidak menggagalkan surat. */
  async function catat(asli: boolean, hasil: string) {
    try {
      await env.DB.prepare(
        `INSERT INTO payment_events (event_id, order_id, payment_id, event_type, amount, verified, payload, received_at, result)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (event_id) DO NOTHING`,
      )
        .bind(
          // event_id unik hanya diisi untuk surat asli: penyerang tidak boleh
          // "memesan" id surat asli yang akan datang.
          asli ? teks(request.headers.get("svix-id")) : null,
          isi.orderId,
          isi.paymentId,
          isi.jenisAsli.slice(0, 100),
          isi.amount !== null && Number.isSafeInteger(isi.amount)
            ? isi.amount
            : null,
          asli ? 1 : 0,
          asli ? mentah : mentah.slice(0, POTONGAN_PALSU),
          sekarang,
          hasil,
        )
        .run();
    } catch (e) {
      console.error("Gagal mencatat payment_events:", String(e));
    }
  }

  // 1. Keaslian surat.
  let asli: boolean;
  try {
    const penyedia = pilihPenyedia(env, new URL(request.url));
    asli = await penyedia.verifyWebhook(request, mentah);
  } catch (e) {
    // Pengaturan server salah (misalnya penyedia tidak dikenal): 503 supaya
    // Sumopod mencoba lagi nanti, setelah pengaturan dibetulkan.
    console.error("Penyedia pembayaran tidak siap untuk webhook:", String(e));
    return balas(503, { ok: false, pesan: "Belum siap" });
  }
  if (!asli) {
    await catat(false, "ditolak-token");
    return balas(401, { ok: false, pesan: "Token webhook tidak valid" });
  }

  // 2. Isi surat.
  if (json === undefined) {
    await catat(true, "ditolak-isi");
    return balas(400, { ok: false, pesan: "Isi webhook tidak terbaca" });
  }
  if (!isi.kabar) {
    // Jenis kabar lain, misalnya payment.test dari tombol "Save & Test" di
    // dashboard (isinya hanya message, project_id, timestamp; tanpa
    // order_id). Dicatat dan dibalas 2xx, tanpa mengubah apa pun.
    await catat(true, "diabaikan-jenis-lain");
    return balas(200, { ok: true, hasil: "diabaikan" });
  }
  if (!isi.orderId) {
    await catat(true, "ditolak-isi");
    return balas(400, { ok: false, pesan: "order_id tidak ada" });
  }

  // 3. Cocokkan dengan pesanan di database.
  const pesanan = await env.DB.prepare(
    `SELECT id, total_amount, status, payment_id FROM orders WHERE id = ?`,
  )
    .bind(isi.orderId)
    .first<BarisPesanan>();
  if (!pesanan) {
    // Surat asli untuk transaksi yang bukan pesanan toko (misalnya tombol tes
    // di dashboard atau transaksi uji UJI-M10-...). Diterima supaya Sumopod
    // tidak mengirim ulang terus, tetapi tidak mengubah apa pun.
    await catat(true, "diabaikan-pesanan-tidak-dikenal");
    return balas(200, { ok: true, hasil: "diabaikan" });
  }
  if (isi.amount !== pesanan.total_amount) {
    await catat(true, "ditolak-nominal");
    return balas(409, { ok: false, pesan: "Nominal tidak cocok" });
  }
  if (pesanan.payment_id && pesanan.payment_id !== isi.paymentId) {
    await catat(true, "ditolak-payment-id");
    return balas(409, { ok: false, pesan: "payment_id tidak cocok" });
  }

  // 4. Ubah status pesanan.
  if (isi.kabar === "completed") {
    const { hasil, tokenBaru } = await tandaiLunas(
      env.DB,
      pesanan,
      isi.paymentId,
      sekarang,
    );
    await catat(true, hasil);
    if (tokenBaru.length > 0) {
      // Token asli hanya ada di sini; kirim sekarang (setelah balasan).
      waitUntil(
        kirimEmailUnduhan(
          env.DB,
          env,
          new URL(request.url),
          pesanan.id,
          tokenBaru,
          false,
        ),
      );
    }
    return balas(200, { ok: true, hasil });
  }

  // Gagal/kedaluwarsa hanya mengubah pesanan yang masih menunggu bayar.
  // Pesanan yang sudah lunas tidak pernah diturunkan.
  const statusBaru = isi.kabar === "failed" ? "failed" : "expired";
  const ubah = await env.DB.prepare(
    `UPDATE orders SET status = ?, updated_at = ? WHERE id = ? AND status = 'pending'`,
  )
    .bind(statusBaru, sekarang, pesanan.id)
    .run();
  const hasil =
    ubah.meta.changes > 0
      ? statusBaru === "failed"
        ? "gagal"
        : "kedaluwarsa"
      : `diabaikan-status-${pesanan.status}`;
  await catat(true, hasil);
  return balas(200, { ok: true, hasil });
};

/**
 * Menandai pesanan lunas dan membuat token unduhan, semuanya dalam satu batch
 * (semua tersimpan atau tidak sama sekali).
 *
 * Pesanan yang tercatat failed/expired tetap boleh menjadi paid: kabar lunas
 * dari Sumopod berarti uang pembeli sudah masuk.
 *
 * Token asli hanya ada di memori di sini; database menyimpan hash-nya.
 * Token yang benar-benar baru tersimpan (RETURNING product_slug) dikembalikan
 * supaya pemanggil bisa mengirimkannya lewat email (Milestone 12).
 */
async function tandaiLunas(
  db: D1Database,
  pesanan: BarisPesanan,
  paymentId: string | null,
  sekarang: string,
): Promise<{ hasil: string; tokenBaru: TokenBaru[] }> {
  const { results: isiPesanan } = await db
    .prepare(`SELECT product_slug FROM order_items WHERE order_id = ?`)
    .bind(pesanan.id)
    .all<{ product_slug: string }>();

  const batasToken = new Date(Date.now() + MASA_TOKEN_MS).toISOString();
  const token = await Promise.all(
    isiPesanan.map(async (i) => {
      const t = buatToken();
      return { slug: i.product_slug, token: t, hash: await hashToken(t) };
    }),
  );

  const [ubah, ...sisipan] = await db.batch<{ product_slug: string }>([
    db
      .prepare(
        `UPDATE orders
            SET status = 'paid',
                paid_at = COALESCE(paid_at, ?),
                payment_id = COALESCE(payment_id, ?),
                updated_at = ?
          WHERE id = ? AND status IN ('pending', 'failed', 'expired')`,
      )
      .bind(sekarang, paymentId, sekarang, pesanan.id),
    // Satu token per template. Webhook ganda: baris sudah ada → DO NOTHING,
    // token lama tetap berlaku dan tidak ada token kedua.
    ...token.map((t) =>
      db
        .prepare(
          `INSERT INTO downloads (id, order_id, product_slug, token_hash, max_downloads, download_count, expires_at, created_at)
           SELECT ?, ?, ?, ?, ?, 0, ?, ?
            WHERE EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = 'paid')
           ON CONFLICT (order_id, product_slug) DO NOTHING
           RETURNING product_slug`,
        )
        .bind(
          crypto.randomUUID(),
          pesanan.id,
          t.slug,
          t.hash,
          BATAS_UNDUHAN,
          batasToken,
          sekarang,
          pesanan.id,
        ),
    ),
  ]);

  const slugBaru = new Set(
    sisipan.flatMap((s) => s.results.map((r) => r.product_slug)),
  );
  const tokenBaru = token
    .filter((t) => slugBaru.has(t.slug))
    .map((t) => ({ slug: t.slug, token: t.token }));
  const n = tokenBaru.length;
  const hasil =
    ubah.meta.changes > 0
      ? `lunas-token-${n}`
      : n > 0
        ? `sudah-lunas-token-${n}`
        : "sudah-lunas";
  return { hasil, tokenBaru };
}

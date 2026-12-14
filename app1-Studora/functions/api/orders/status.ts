// GET /api/orders/status?nomor=SMT-... (Milestone 12): status asli pesanan.
//
// Dipakai halaman /pesanan/<nomor>. Status selalu diambil dari database,
// yang hanya diubah oleh webhook Sumopod yang terbukti asli (Milestone 11).
// Parameter ?order_id=&status= yang ditambahkan Sumopod ke alamat kembali
// TIDAK pernah dipercaya.
//
// Yang dibalas sengaja sedikit: status, isi dan total, waktu, email yang
// disamarkan (m***a@gmail.com), dan link bayar selama masih menunggu bayar.
// Nama lengkap, email lengkap, dan link unduhan TIDAK pernah dibalas di sini:
// link unduhan hanya dikirim ke email pembeli (keputusan pemilik M12).
//
// Nomor pesanan berisi 100 bit acak, jadi mustahil ditebak; siapa yang tahu
// nomornya (pembeli, lewat alamat kembali Sumopod dan email) boleh melihat
// ringkasan ini.

import { samarkanEmail } from "../../lib/email";
import { POLA_NOMOR } from "../../../src/components/pesanan/skema-cek";

interface Env {
  DB: D1Database;
}

interface BarisPesanan {
  id: string;
  customer_email: string;
  total_amount: number;
  status: "pending" | "paid" | "failed" | "expired";
  created_at: string;
  expires_at: string;
  paid_at: string | null;
  payment_url: string | null;
  email_sent_at: string | null;
  email_error: string | null;
}

function balas(status: number, isi: unknown) {
  return Response.json(isi, {
    status,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}

/** Link bayar hanya dibalas bila https (Sumopod) atau alamat situs ini (tiruan di laptop). */
function linkBayarAman(teks: string | null, situs: URL): string | null {
  if (!teks) return null;
  try {
    const u = new URL(teks);
    if (u.protocol === "https:" || u.origin === situs.origin) return u.href;
  } catch {
    // alamat rusak
  }
  return null;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const nomor = (url.searchParams.get("nomor") ?? "").trim().toUpperCase();
  if (!POLA_NOMOR.test(nomor)) {
    return balas(404, { ok: false, pesan: "Pesanan tidak ditemukan." });
  }

  const pesanan = await env.DB.prepare(
    `SELECT id, customer_email, total_amount, status, created_at, expires_at,
            paid_at, payment_url, email_sent_at, email_error
       FROM orders WHERE id = ?`,
  )
    .bind(nomor)
    .first<BarisPesanan>();
  if (!pesanan) {
    return balas(404, { ok: false, pesan: "Pesanan tidak ditemukan." });
  }

  const sekarang = new Date().toISOString();
  const [{ results: item }, unduhan] = await Promise.all([
    env.DB.prepare(
      `SELECT product_name AS nama, unit_price AS harga
         FROM order_items WHERE order_id = ? ORDER BY rowid`,
    )
      .bind(nomor)
      .all<{ nama: string; harga: number }>(),
    env.DB.prepare(
      `SELECT COUNT(*) AS aktif FROM downloads
        WHERE order_id = ? AND expires_at > ? AND download_count < max_downloads`,
    )
      .bind(nomor, sekarang)
      .first<{ aktif: number }>(),
  ]);

  // Pesanan pending yang lewat batas bayar ditampilkan sebagai kedaluwarsa,
  // walau kabar payment.expired belum datang (database tidak diubah di sini).
  const status =
    pesanan.status === "pending" && pesanan.expires_at <= sekarang
      ? "expired"
      : pesanan.status;

  return balas(200, {
    ok: true,
    nomor: pesanan.id,
    status,
    total: pesanan.total_amount,
    item,
    dibuat: pesanan.created_at,
    batasBayar: pesanan.expires_at,
    dibayar: pesanan.paid_at,
    emailSamaran: samarkanEmail(pesanan.customer_email),
    linkBayar:
      status === "pending" ? linkBayarAman(pesanan.payment_url, url) : null,
    email: {
      terkirim: pesanan.email_sent_at !== null,
      gagal: pesanan.email_sent_at === null && pesanan.email_error !== null,
    },
    unduhanAktif: unduhan?.aktif ?? 0,
  });
};

// Mengirim email berisi link /unduh/<token> untuk satu pesanan (Milestone 12).
//
// Dipakai dari dua tempat:
// - Webhook Sumopod (functions/api/webhooks/sumopod.ts), tepat setelah token
//   baru dibuat. Token asli hanya ada di memori di sana, jadi email harus
//   dikirim dari situ.
// - Tombol "Kirim Ulang Email" (functions/api/orders/resend-email.ts), yang
//   membuat token pengganti.
//
// Hasil setiap percobaan dicatat di orders (email_sent_at, email_attempts,
// email_error; migrasi 0004), jadi pesanan lunas yang emailnya gagal bisa
// ditemukan dengan:
//   SELECT id FROM orders WHERE status='paid' AND email_sent_at IS NULL;

import { pilihPengirimEmail, suratUnduhan, type EnvEmail } from "./email";
import { BATAS_UNDUHAN } from "./token-unduhan";

export interface TokenBaru {
  slug: string;
  token: string;
}

interface BarisPesanan {
  customer_name: string;
  customer_email: string;
}

export async function kirimEmailUnduhan(
  db: D1Database,
  env: EnvEmail,
  alamatSitus: URL,
  nomor: string,
  token: TokenBaru[],
  kirimUlang: boolean,
): Promise<{ ok: true } | { ok: false; galat: string }> {
  const sekarang = new Date().toISOString();
  let hasil: { ok: true } | { ok: false; galat: string };
  try {
    if (token.length === 0) throw new Error("Tidak ada token untuk dikirim");
    const pesanan = await db
      .prepare(`SELECT customer_name, customer_email FROM orders WHERE id = ?`)
      .bind(nomor)
      .first<BarisPesanan>();
    if (!pesanan) throw new Error("Pesanan tidak ditemukan");

    const { results: baris } = await db
      .prepare(
        `SELECT i.product_slug, i.product_name, d.expires_at
           FROM order_items i
           JOIN downloads d
             ON d.order_id = i.order_id AND d.product_slug = i.product_slug
          WHERE i.order_id = ?`,
      )
      .bind(nomor)
      .all<{
        product_slug: string;
        product_name: string;
        expires_at: string;
      }>();
    const info = new Map(baris.map((b) => [b.product_slug, b]));

    const item = token.map((t) => ({
      nama: info.get(t.slug)?.product_name ?? t.slug,
      link: `${alamatSitus.origin}/unduh/${t.token}`,
    }));
    // Semua token satu pesanan dibuat bersamaan, jadi batasnya sama.
    const berlakuSampai =
      token
        .map((t) => info.get(t.slug)?.expires_at)
        .filter((x): x is string => Boolean(x))
        .sort()[0] ?? sekarang;

    const isi = suratUnduhan({
      namaPembeli: pesanan.customer_name,
      nomor,
      item,
      berlakuSampai,
      batasUnduhan: BATAS_UNDUHAN,
      halamanPesanan: `${alamatSitus.origin}/pesanan/${nomor}`,
      kirimUlang,
    });
    const pengirim = pilihPengirimEmail(env, alamatSitus);
    await pengirim.kirim({
      ke: { email: pesanan.customer_email, nama: pesanan.customer_name },
      ...isi,
    });
    hasil = { ok: true };
  } catch (e) {
    hasil = { ok: false, galat: String(e).slice(0, 500) };
    console.error(`Email unduhan ${nomor} gagal:`, hasil.galat);
  }

  try {
    await db
      .prepare(
        `UPDATE orders
            SET email_attempts = email_attempts + 1,
                email_sent_at = CASE WHEN ? THEN ? ELSE email_sent_at END,
                email_error = ?
          WHERE id = ?`,
      )
      .bind(hasil.ok ? 1 : 0, sekarang, hasil.ok ? null : hasil.galat, nomor)
      .run();
  } catch (e) {
    console.error(`Gagal mencatat hasil email ${nomor}:`, String(e));
  }
  return hasil;
}

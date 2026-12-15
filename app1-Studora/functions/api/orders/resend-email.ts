// POST /api/orders/resend-email (Milestone 12): tombol "Kirim Ulang Email"
// di /pesanan/<nomor> untuk pesanan yang sudah lunas.
//
// Database hanya menyimpan hash token, jadi link lama tidak bisa dikirim
// ulang. Yang terjadi: token PENGGANTI dibuat untuk setiap template yang
// masih berlaku, emailnya dikirim ke email pembeli (BUKAN ke alamat yang
// diketik pengunjung), dan baru setelah email diterima penyedia, hash di
// database diganti. Link lama lalu tidak berlaku. Masa berlaku dan sisa
// jatah unduhan TIDAK di-reset (tetap 7 hari sejak lunas, maksimal 5 kali).
//
// Pembatas: maksimal 3 kali per jam per pesanan, dan 10 kali per jam per IP,
// supaya tombol ini tidak bisa dipakai untuk membanjiri inbox pembeli.

import { POLA_NOMOR } from "../../../src/components/pesanan/skema-cek";
import { EMAIL_TOKO } from "../../../src/data/toko";
import { samarkanEmail, type EnvEmail } from "../../lib/email";
import {
  bolehMencoba,
  ipPengunjung,
  sidikJari,
} from "../../lib/batas-percobaan";
import { kirimEmailUnduhan } from "../../lib/kirim-unduhan";
import { buatToken, hashToken } from "../../lib/token-unduhan";

interface Env extends EnvEmail {
  DB: D1Database;
}

const JAM_MS = 60 * 60 * 1000;

function balas(status: number, isi: unknown) {
  return Response.json(isi, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!request.headers.get("Content-Type")?.includes("application/json")) {
    return balas(415, { ok: false, pesan: "Kirim data dalam format JSON." });
  }
  let nomor = "";
  try {
    const json = (await request.json()) as { nomor?: unknown };
    if (typeof json.nomor === "string") nomor = json.nomor.trim().toUpperCase();
  } catch {
    // dibalas di bawah
  }
  if (!POLA_NOMOR.test(nomor)) {
    return balas(404, { ok: false, pesan: "Pesanan tidak ditemukan." });
  }

  const terlaluSering = () =>
    balas(429, {
      ok: false,
      pesan:
        "Email sudah dikirim ulang beberapa kali. Tunggu 1 jam, dan periksa juga folder Spam atau Promosi.",
    });
  const ip = await sidikJari(ipPengunjung(request));
  if (!(await bolehMencoba(env.DB, `kirim-ip:${ip}`, 10, JAM_MS))) {
    return terlaluSering();
  }

  const pesanan = await env.DB.prepare(
    `SELECT status, customer_email FROM orders WHERE id = ?`,
  )
    .bind(nomor)
    .first<{ status: string; customer_email: string }>();
  if (!pesanan) {
    return balas(404, { ok: false, pesan: "Pesanan tidak ditemukan." });
  }
  if (pesanan.status !== "paid") {
    return balas(409, {
      ok: false,
      pesan: "Pesanan ini belum lunas, jadi belum ada file yang bisa dikirim.",
    });
  }

  // Jatah per pesanan baru dihitung untuk pesanan lunas, supaya klik
  // sebelum lunas tidak menghabiskan jatah kirim ulang.
  if (!(await bolehMencoba(env.DB, `kirim:${nomor}`, 3, JAM_MS))) {
    return terlaluSering();
  }

  const sekarang = new Date().toISOString();
  const { results: aktif } = await env.DB.prepare(
    `SELECT product_slug FROM downloads
      WHERE order_id = ? AND expires_at > ? AND download_count < max_downloads`,
  )
    .bind(nomor, sekarang)
    .all<{ product_slug: string }>();
  if (aktif.length === 0) {
    return balas(410, {
      ok: false,
      pesan: `Link unduhan pesanan ini sudah habis masa berlaku atau jatah unduhannya. Hubungi kami di ${EMAIL_TOKO} dengan menyebut nomor pesanan.`,
    });
  }

  const pengganti = await Promise.all(
    aktif.map(async (a) => {
      const token = buatToken();
      return { slug: a.product_slug, token, hash: await hashToken(token) };
    }),
  );

  const kirim = await kirimEmailUnduhan(
    env.DB,
    env,
    new URL(request.url),
    nomor,
    pengganti,
    true,
  );
  if (!kirim.ok) {
    return balas(502, {
      ok: false,
      pesan:
        "Email belum berhasil dikirim. Link lama masih berlaku. Coba lagi beberapa menit lagi, ya.",
    });
  }

  // Email sudah diterima penyedia: baru sekarang link lama diganti.
  await env.DB.batch(
    pengganti.map((p) =>
      env.DB.prepare(
        `UPDATE downloads SET token_hash = ? WHERE order_id = ? AND product_slug = ?`,
      ).bind(p.hash, nomor, p.slug),
    ),
  );

  return balas(200, {
    ok: true,
    emailSamaran: samarkanEmail(pesanan.customer_email),
  });
};

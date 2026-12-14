// POST /api/orders/lookup (Milestone 12): form /cek-pesanan.
//
// Pembeli mengisi email + nomor pesanan. Bila keduanya cocok dengan SATU
// pesanan yang sama, server membalas nomornya dan halaman pindah ke
// /pesanan/<nomor>. Ibarat meja informasi: petugas hanya membuka laci kalau
// nama dan nomor tiket sama-sama benar.
//
// Pengaman:
// - Email salah, nomor salah, atau keduanya salah dibalas dengan pesan yang
//   SAMA PERSIS, jadi tidak bisa dipakai menebak email siapa yang pernah
//   memesan atau nomor mana yang ada.
// - Pembatas percobaan: maksimal 10 percobaan per 15 menit per IP (IP hanya
//   disimpan sebagai hash; functions/lib/batas-percobaan.ts).
// - Cloudflare Turnstile, seperti checkout.

import { skemaCekPesanan } from "../../../src/components/pesanan/skema-cek";
import {
  bolehMencoba,
  ipPengunjung,
  sidikJari,
} from "../../lib/batas-percobaan";
import { periksaTurnstile } from "../../lib/turnstile";

interface Env {
  DB: D1Database;
  TURNSTILE_SECRET_KEY?: string;
}

const BATAS_PERCOBAAN = 10;
const JENDELA_MS = 15 * 60 * 1000;
const UKURAN_MAKS = 5_000;
const TIDAK_DITEMUKAN =
  "Pesanan tidak ditemukan. Periksa lagi email dan nomor pesanan di email konfirmasi kamu.";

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
  const mentah = await request.text();
  if (mentah.length > UKURAN_MAKS) {
    return balas(413, { ok: false, pesan: "Data yang dikirim terlalu besar." });
  }
  let json: unknown;
  try {
    json = JSON.parse(mentah);
  } catch {
    return balas(400, { ok: false, pesan: "Data yang dikirim bukan JSON." });
  }

  const cek = skemaCekPesanan.safeParse(json);
  if (!cek.success) {
    const kolom: Record<string, string> = {};
    for (const masalah of cek.error.issues) {
      const n = String(masalah.path[0] ?? "umum");
      kolom[n] ??= masalah.message;
    }
    return balas(400, {
      ok: false,
      pesan: "Ada isian yang belum benar.",
      kolom,
    });
  }
  const { email, nomor, turnstileToken } = cek.data;

  // Pembatas dihitung sebelum Turnstile dan database, supaya tebak-tebakan
  // berhenti secepat mungkin.
  const ip = ipPengunjung(request);
  const boleh = await bolehMencoba(
    env.DB,
    `cek:${await sidikJari(ip)}`,
    BATAS_PERCOBAAN,
    JENDELA_MS,
  );
  if (!boleh) {
    return balas(429, {
      ok: false,
      pesan:
        "Terlalu banyak percobaan. Tunggu 15 menit, lalu coba lagi dengan email dan nomor dari email konfirmasi.",
    });
  }

  if (!env.TURNSTILE_SECRET_KEY) {
    console.error("TURNSTILE_SECRET_KEY belum diatur");
    return balas(503, {
      ok: false,
      pesan: "Cek pesanan sedang tidak bisa dipakai. Coba lagi nanti, ya.",
    });
  }
  const manusia = await periksaTurnstile(
    turnstileToken,
    env.TURNSTILE_SECRET_KEY,
    request.headers.get("CF-Connecting-IP"),
  );
  if (!manusia) {
    return balas(403, {
      ok: false,
      pesan: "Pemeriksaan keamanan gagal.",
      kolom: {
        turnstileToken:
          "Pemeriksaan keamanan gagal atau kedaluwarsa. Tunggu sampai muncul tanda centang, lalu tekan Cek Pesanan lagi.",
      },
    });
  }

  // Email dan nomor harus cocok dengan pesanan yang sama.
  const ada = await env.DB.prepare(
    `SELECT id FROM orders WHERE id = ? AND customer_email = ?`,
  )
    .bind(nomor, email)
    .first<{ id: string }>();
  if (!ada) return balas(404, { ok: false, pesan: TIDAK_DITEMUKAN });

  return balas(200, { ok: true, nomor: ada.id });
};

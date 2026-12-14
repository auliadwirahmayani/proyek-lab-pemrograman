// Sumopod Managed Payment (Milestone 10).
//
// Bentuk jawaban di bawah diambil dari percobaan sandbox nyata, bukan tebakan
// (docs/sumopod-notes.md, "Hasil percobaan sandbox"): HTTP 201 berisi
// payment_id, order_id, amount, fee, net_amount, currency, payment_link_url,
// payment_code, payment_code_type, payment_channel_used, status, expires_at.
// Galat: {"message": "...", "request_id": "..."}.
//
// Rahasia dari environment (lokal .dev.vars, online secret Cloudflare):
// - SUMOPOD_API_KEY        : header X-Api-Key.
// - SUMOPOD_WEBHOOK_TOKEN  : token whtok_... untuk verifyWebhook (dipakai M11).
// Alamat API (bukan rahasia) dari SUMOPOD_API_BASE di wrangler.toml:
// sandbox sekarang, diganti ke alamat Live di Milestone 15.

import { z } from "zod";
import {
  GalatPembayaran,
  samaRahasia,
  type BuatPembayaran,
  type Pembayaran,
  type PaymentProvider,
} from "./provider";

export interface EnvSumopod {
  SUMOPOD_API_BASE?: string;
  /** Alamat situs online (https), pengganti alamat kembali http di laptop. */
  ALAMAT_SITUS?: string;
  SUMOPOD_API_KEY?: string;
  SUMOPOD_WEBHOOK_TOKEN?: string;
}

/** Batas tunggu jawaban Sumopod. Sandbox biasanya < 1 detik. */
const BATAS_TUNGGU_MS = 15_000;

/** Kolom yang kita pakai dari jawaban sukses; kolom lain dibiarkan. */
const skemaJawaban = z.object({
  payment_id: z.string().min(1).max(200),
  order_id: z.string(),
  amount: z.number(),
  payment_link_url: z
    .string()
    .url()
    .refine((u) => u.startsWith("https://"), "payment_link_url bukan https"),
});

/**
 * Sumopod menolak alamat kembali yang bukan https, misalnya http://localhost
 * (HTTP 400: "SuccessReturnURL ... failed on the 'redirecturl' tag", dicoba
 * 14 Desember 2026). Saat diuji dari laptop, alamat kembali dipindah ke situs
 * online (ALAMAT_SITUS) dengan jalur yang sama. Di situs online tidak berubah.
 */
function alamatKembali(url: string, situs: string | undefined): string {
  const u = new URL(url);
  if (u.protocol === "https:") return u.toString();
  if (!situs?.startsWith("https://")) {
    throw new GalatPembayaran(
      "Alamat kembali bukan https dan ALAMAT_SITUS belum diatur",
    );
  }
  return new URL(u.pathname + u.search, situs).toString();
}

export function buatSumopod(env: EnvSumopod): PaymentProvider {
  const dasar = env.SUMOPOD_API_BASE?.replace(/\/+$/, "");
  const kunci = env.SUMOPOD_API_KEY;
  if (!dasar || !dasar.startsWith("https://")) {
    throw new GalatPembayaran("SUMOPOD_API_BASE belum diatur atau bukan https");
  }
  if (!kunci) throw new GalatPembayaran("SUMOPOD_API_KEY belum diatur");

  return {
    nama: "sumopod",

    async createPayment(data: BuatPembayaran): Promise<Pembayaran> {
      let res: Response;
      try {
        res = await fetch(`${dasar}/api/v1/payments`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "X-Api-Key": kunci,
          },
          body: JSON.stringify({
            order_id: data.orderId,
            amount: data.amount,
            currency: "IDR",
            payment_method_type_code: "QRIS",
            expires_in_hours: data.expiresInHours,
            success_return_url: alamatKembali(
              data.successUrl,
              env.ALAMAT_SITUS,
            ),
            cancel_return_url: alamatKembali(data.cancelUrl, env.ALAMAT_SITUS),
          }),
          signal: AbortSignal.timeout(BATAS_TUNGGU_MS),
        });
      } catch (e) {
        throw new GalatPembayaran(
          `Tidak bisa menghubungi Sumopod: ${String(e)}`,
        );
      }

      const teks = await res.text();
      let json: unknown;
      try {
        json = JSON.parse(teks);
      } catch {
        json = undefined;
      }

      if (!res.ok) {
        const pesan =
          (json as { message?: unknown } | undefined)?.message ??
          teks.slice(0, 200);
        throw new GalatPembayaran(
          `Sumopod menolak (HTTP ${res.status}): ${String(pesan)}`,
          res.status,
        );
      }

      const cek = skemaJawaban.safeParse(json);
      if (!cek.success) {
        throw new GalatPembayaran(
          `Jawaban Sumopod tidak sesuai bentuk yang dikenal: ${cek.error.issues
            .map((m) => `${m.path.join(".")}: ${m.message}`)
            .join("; ")}`,
          res.status,
        );
      }
      // Pastikan transaksi yang dibuat memang untuk pesanan dan nominal ini.
      if (
        cek.data.order_id !== data.orderId ||
        cek.data.amount !== data.amount
      ) {
        throw new GalatPembayaran(
          `Jawaban Sumopod tidak cocok: order_id ${cek.data.order_id}, amount ${cek.data.amount}`,
          res.status,
        );
      }
      return {
        paymentId: cek.data.payment_id,
        paymentUrl: cek.data.payment_link_url,
      };
    },

    // Cara X-Webhook-Token (whtok_...). Cara Svix (whsec_...) bisa ditambah
    // di sini pada M11 bila dipilih; kode toko tidak perlu berubah.
    async verifyWebhook(request: Request): Promise<boolean> {
      const rahasia = env.SUMOPOD_WEBHOOK_TOKEN;
      const dikirim = request.headers.get("X-Webhook-Token");
      if (!rahasia || !dikirim) return false;
      return samaRahasia(dikirim, rahasia);
    },
  };
}

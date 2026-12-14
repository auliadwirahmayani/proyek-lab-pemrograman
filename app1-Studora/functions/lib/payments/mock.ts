// Penyedia pembayaran TIRUAN untuk uji di laptop (Milestone 10).
//
// Tidak menghubungi internet dan tidak butuh API key. "Halaman bayar"-nya
// langsung alamat kembali (successUrl) ditambah ?tiruan=1, jadi alur checkout
// bisa dicoba sampai ujung tanpa Sumopod.
//
// Hanya boleh dipakai di laptop: pilih.ts menolak tiruan bila alamat situs
// bukan localhost/127.0.0.1, supaya webhook palsu tidak pernah diterima di
// situs online.

import {
  GalatPembayaran,
  samaRahasia,
  type BuatPembayaran,
  type Pembayaran,
  type PaymentProvider,
} from "./provider";

/** Token webhook tiruan, hanya berlaku untuk penyedia tiruan di laptop. */
export const TOKEN_WEBHOOK_TIRUAN = "whtok_tiruan_semestar_lokal";

/**
 * gagal = true meniru Sumopod yang menolak (PAYMENT_PROVIDER=tiruan-gagal),
 * untuk menguji pesan galat di checkout.
 */
export function buatTiruan(gagal = false): PaymentProvider {
  return {
    nama: gagal ? "tiruan-gagal" : "tiruan",

    async createPayment(data: BuatPembayaran): Promise<Pembayaran> {
      if (gagal) {
        throw new GalatPembayaran("Tiruan: penyedia menolak (uji galat)", 500);
      }
      const url = new URL(data.successUrl);
      url.searchParams.set("tiruan", "1");
      return {
        paymentId: `tiruan-${crypto.randomUUID()}`,
        paymentUrl: url.toString(),
      };
    },

    async verifyWebhook(request: Request): Promise<boolean> {
      const dikirim = request.headers.get("X-Webhook-Token");
      if (!dikirim) return false;
      return samaRahasia(dikirim, TOKEN_WEBHOOK_TIRUAN);
    },
  };
}

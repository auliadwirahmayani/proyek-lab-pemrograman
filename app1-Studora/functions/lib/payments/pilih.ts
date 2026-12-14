// Memilih penyedia pembayaran dari environment PAYMENT_PROVIDER (Milestone 10).
//
//   (kosong)      : Sumopod, bawaan. Dipakai di situs online.
//   sumopod       : Sumopod juga.
//   tiruan        : mock.ts, hanya di laptop.
//   tiruan-gagal  : mock.ts yang selalu menolak, hanya di laptop (uji galat).
//
// Uji lokal dengan tiruan: tulis PAYMENT_PROVIDER=tiruan di .dev.vars.
// PAYMENT_PROVIDER sengaja tidak ada di [vars] wrangler.toml, karena nilai di
// sana menimpa .dev.vars dan --binding saat wrangler pages dev (dicoba
// 14 Desember 2026). Tiruan ditolak bila alamat situs bukan laptop.
//
// Nilai lain → galat (gagal tertutup, tidak diam-diam memakai tiruan).

import { GalatPembayaran, type PaymentProvider } from "./provider";
import { buatSumopod, type EnvSumopod } from "./sumopod";
import { buatTiruan } from "./mock";

export interface EnvPembayaran extends EnvSumopod {
  PAYMENT_PROVIDER?: string;
}

const LAPTOP = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function pilihPenyedia(
  env: EnvPembayaran,
  alamatSitus: URL,
): PaymentProvider {
  const pilihan = env.PAYMENT_PROVIDER?.trim() || "sumopod";
  if (pilihan === "sumopod") return buatSumopod(env);
  if (pilihan === "tiruan" || pilihan === "tiruan-gagal") {
    if (!LAPTOP.has(alamatSitus.hostname)) {
      throw new GalatPembayaran(
        `Penyedia tiruan ditolak di ${alamatSitus.hostname}; hanya untuk laptop`,
      );
    }
    return buatTiruan(pilihan === "tiruan-gagal");
  }
  throw new GalatPembayaran(`PAYMENT_PROVIDER tidak dikenal: ${pilihan}`);
}

import { z } from "zod";

// Aturan isian form /cek-pesanan (Milestone 12), dipakai di browser dan di
// server (functions/api/orders/lookup.ts), sama seperti skema-checkout.ts.

/** Nomor pesanan: SMT- lalu 20 huruf Crockford base32 (tanpa I, L, O, U). */
export const POLA_NOMOR = /^SMT-[0-9A-HJKMNP-TV-Z]{20}$/;

export const skemaCekPesanan = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email belum diisi. Tulis email yang kamu pakai saat checkout.")
    .max(254, "Email terlalu panjang. Periksa lagi alamatnya.")
    .pipe(
      z.email(
        "Email belum benar. Tulis lengkap dengan @ dan nama domain, misalnya nama@gmail.com.",
      ),
    )
    .transform((e) => e.toLowerCase()),
  nomor: z
    .string()
    .trim()
    .min(1, "Nomor pesanan belum diisi. Nomornya ada di email konfirmasi.")
    .transform((n) => n.toUpperCase().replace(/\s+/g, ""))
    .pipe(
      z
        .string()
        .regex(
          POLA_NOMOR,
          "Nomor pesanan belum benar. Bentuknya SMT- lalu 20 huruf dan angka, misalnya SMT-7K3Q9XWD2MPAR8TB4FHN.",
        ),
    ),
  turnstileToken: z
    .string({ error: "Tunggu sebentar sampai pemeriksaan keamanan selesai." })
    .min(1, "Tunggu sebentar sampai pemeriksaan keamanan selesai."),
});

export type IsianCekPesanan = z.infer<typeof skemaCekPesanan>;

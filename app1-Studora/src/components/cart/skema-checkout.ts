import { z } from "zod";
import data from "../../data/products.json";

// Aturan isian checkout (Milestone 7), ditulis dengan Zod.
// Skema yang sama nanti dipakai lagi di server (Milestone 8), karena
// pemeriksaan di browser bisa diakali: browser hanya membantu pembeli
// melihat kesalahan lebih cepat, server yang memutuskan.
//
// Pesan galat mengikuti docs/design-system.md bagian 8: jelaskan apa yang
// salah dan apa yang harus dilakukan.

const slugDijual = data.filter((p) => p.siapDijual).map((p) => p.slug);

export const skemaCheckout = z.object({
  nama: z
    .string()
    .trim()
    .min(
      1,
      "Nama belum diisi. Isi dulu ya, supaya pesanan tercatat atas namamu.",
    )
    .min(2, "Nama terlalu pendek. Tulis minimal 2 huruf.")
    .max(80, "Nama terlalu panjang. Maksimal 80 huruf."),
  email: z
    .string()
    .trim()
    .min(1, "Email belum diisi. Isi dulu ya, supaya file bisa dikirim.")
    .max(254, "Email terlalu panjang. Periksa lagi alamatnya.")
    .pipe(
      z.email(
        "Email belum benar. Tulis lengkap dengan @ dan nama domain, misalnya nama@gmail.com.",
      ),
    )
    .transform((e) => e.toLowerCase()),
  setujuRefund: z.literal(true, {
    error: "Centang dulu ya, tanda kamu sudah membaca Kebijakan Refund.",
  }),
  produk: z
    .array(
      z.enum(slugDijual, {
        error:
          "Ada template di keranjang yang tidak dikenali. Buka keranjang, lalu coba lagi.",
      }),
      {
        error: "Isi keranjang tidak dikenali. Muat ulang halaman ini.",
      },
    )
    .min(1, "Keranjang masih kosong. Pilih template dulu.")
    .refine((daftar) => new Set(daftar).size === daftar.length, {
      error: "Setiap template hanya bisa dibeli satu kali.",
    }),
  turnstileToken: z
    .string({ error: "Tunggu sebentar sampai pemeriksaan keamanan selesai." })
    .min(1, "Tunggu sebentar sampai pemeriksaan keamanan selesai."),
});

export type IsianCheckout = z.infer<typeof skemaCheckout>;

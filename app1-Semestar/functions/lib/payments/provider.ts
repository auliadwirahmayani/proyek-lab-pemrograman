// Antarmuka penyedia pembayaran (Milestone 10).
//
// Ibarat colokan standar: kode toko (functions/api/orders.ts, nanti webhook
// M11) hanya memanggil createPayment() dan verifyWebhook() dari sini, tanpa
// tahu siapa penyedianya. Ganti gateway = tambah satu file implementasi di
// folder ini dan satu baris di pilih.ts; kode toko tidak berubah.
//
// Implementasi:
// - sumopod.ts : Sumopod Managed Payment (sandbox sekarang, Live di M15).
// - mock.ts    : tiruan untuk uji di laptop, tanpa internet dan tanpa API key.

export interface BuatPembayaran {
  /** Nomor pesanan kita, misalnya SMT-7K3Q9XWD2MPAR8TB4FHN. */
  orderId: string;
  /** Total rupiah bulat, dihitung server dari tabel products. */
  amount: number;
  /** Masa bayar dalam jam (Sumopod: maksimal 24). */
  expiresInHours: number;
  /** Ke mana pembeli dikembalikan setelah bayar. */
  successUrl: string;
  /** Ke mana pembeli dikembalikan bila batal. */
  cancelUrl: string;
}

export interface Pembayaran {
  /** Nomor transaksi dari penyedia; disimpan di orders.payment_id. */
  paymentId: string;
  /** Halaman bayar milik penyedia; pembeli diarahkan ke sini. */
  paymentUrl: string;
}

export interface PaymentProvider {
  readonly nama: string;
  createPayment(data: BuatPembayaran): Promise<Pembayaran>;
  /**
   * true hanya bila webhook terbukti dikirim penyedia asli.
   * rawBody = isi mentah request (dibutuhkan cara verifikasi bertanda tangan).
   */
  verifyWebhook(request: Request, rawBody: string): Promise<boolean>;
}

/** Galat dari penyedia. Pesannya untuk log server, bukan untuk pembeli. */
export class GalatPembayaran extends Error {
  constructor(
    pesan: string,
    readonly statusHttp?: number,
  ) {
    super(pesan);
    this.name = "GalatPembayaran";
  }
}

/**
 * Membandingkan dua teks rahasia dalam waktu yang sama panjang, apa pun
 * isinya, supaya penyerang tidak bisa menebak huruf demi huruf dari lamanya
 * jawaban. Keduanya di-hash dulu agar panjangnya selalu sama.
 */
export async function samaRahasia(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(ha, hb);
}

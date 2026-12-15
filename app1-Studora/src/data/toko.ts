// Data toko yang dipakai di banyak tempat (website dan functions/).
// Email toko = Gmail khusus toko (bukan Gmail pribadi pemilik), yang juga
// menjadi pengirim email pesanan (secret EMAIL_PENGIRIM di Brevo).
// Keputusan pemilik di Milestone 13. Kalau alamatnya berganti, ganti di sini
// DAN di EMAIL_PENGIRIM (.dev.vars + secret Cloudflare), lalu verifikasi
// pengirim barunya di Brevo.

export const EMAIL_TOKO = "semestar26@gmail.com";

/** Batas hari untuk melapor file rusak (Kebijakan Refund). */
export const BATAS_LAPOR_HARI = 7;

/** Tautan mailto: ke email toko, subjek opsional (misalnya nomor pesanan). */
export function mailtoToko(subjek?: string): string {
  return subjek
    ? `mailto:${EMAIL_TOKO}?subject=${encodeURIComponent(subjek)}`
    : `mailto:${EMAIL_TOKO}`;
}

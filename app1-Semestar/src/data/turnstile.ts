// Kunci situs Cloudflare Turnstile (Milestone 14).
//
// Ibarat dua jenis kartu satpam: kartu UJI selalu lolos (untuk laptop), kartu
// ASLI benar-benar memeriksa pengunjung (untuk situs online).
// Kunci situs memang publik (terlihat di HTML siapa pun), jadi boleh ditulis
// di repo. Pasangannya, kunci RAHASIA, tidak pernah masuk repo: lokal di
// .dev.vars (kunci rahasia uji), online sebagai secret Cloudflare
// TURNSTILE_SECRET_KEY (kunci rahasia asli).
//
// Kunci mana yang dipakai ditentukan saat build:
// - npm run build        → kunci uji (untuk wrangler pages dev di laptop,
//                          karena kunci asli hanya berlaku di hostname online).
// - npm run build:online → kunci asli (dipakai npm run deploy).
// - PUBLIC_TURNSTILE_SITE_KEY, bila diisi, mengalahkan keduanya.

/** Kunci situs uji resmi Cloudflare: selalu lolos, bertuliskan "Hanya untuk pengujian". */
export const KUNCI_SITUS_UJI = "1x00000000000000000000AA";

/** Kunci situs asli widget "Semestar" (hostname semestar.site, www.semestar.site, semestar.pages.dev). */
export const KUNCI_SITUS_ASLI = "0x4AAAAAAGwmFQjeqAoDmnLZ";

function pilihKunci(): string {
  const paksa = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY;
  if (paksa) return paksa;
  if (import.meta.env.MODE === "online") {
    if (!KUNCI_SITUS_ASLI) {
      // Lebih baik build gagal daripada situs online diam-diam memakai kunci uji.
      throw new Error(
        "KUNCI_SITUS_ASLI Turnstile belum diisi (src/data/turnstile.ts)",
      );
    }
    return KUNCI_SITUS_ASLI;
  }
  return KUNCI_SITUS_UJI;
}

export const KUNCI_SITUS_TURNSTILE = pilihKunci();

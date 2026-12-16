// Pembatas percobaan (rate limit) sederhana di D1 (Milestone 12).
//
// Ibarat buku tamu satpam: setiap percobaan dicatat dengan kunci (misalnya
// IP pengunjung) dan waktunya. Kalau dalam jangka waktu tertentu kunci itu
// sudah tercatat terlalu sering, percobaan berikutnya ditolak dulu.
//
// Hitung lalu catat bukan satu perintah atomik, jadi dua percobaan yang
// datang tepat bersamaan bisa sama-sama lolos. Untuk toko kecil itu cukup:
// tujuannya mencegah tebak-tebakan ribuan kali, bukan hitungan yang presisi.

/** SHA-256 heksadesimal; dipakai supaya IP tidak disimpan mentah. */
export async function sidikJari(teks: string): Promise<string> {
  const hasil = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(teks),
  );
  return Array.from(new Uint8Array(hasil), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

/**
 * true = boleh (percobaan ini sudah dicatat); false = sudah melewati batas.
 * @param batas jumlah percobaan maksimal dalam jendela waktu
 * @param jendelaMs panjang jendela waktu dalam milidetik
 */
export async function bolehMencoba(
  db: D1Database,
  kunci: string,
  batas: number,
  jendelaMs: number,
): Promise<boolean> {
  const sekarang = Date.now();
  const sejak = new Date(sekarang - jendelaMs).toISOString();
  const baris = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM rate_limits WHERE kunci = ? AND waktu > ?`,
    )
    .bind(kunci, sejak)
    .first<{ n: number }>();
  if ((baris?.n ?? 0) >= batas) return false;

  const perintah = [
    db
      .prepare(`INSERT INTO rate_limits (kunci, waktu) VALUES (?, ?)`)
      .bind(kunci, new Date(sekarang).toISOString()),
  ];
  // Sesekali (sekitar 1 dari 20 percobaan) buang catatan lebih tua dari 1 hari.
  if (Math.random() < 0.05) {
    perintah.push(
      db
        .prepare(`DELETE FROM rate_limits WHERE waktu < ?`)
        .bind(new Date(sekarang - 24 * 60 * 60 * 1000).toISOString()),
    );
  }
  await db.batch(perintah);
  return true;
}

/** IP pengunjung menurut Cloudflare (di laptop bisa kosong). */
export function ipPengunjung(request: Request): string {
  return request.headers.get("CF-Connecting-IP") ?? "tanpa-ip";
}

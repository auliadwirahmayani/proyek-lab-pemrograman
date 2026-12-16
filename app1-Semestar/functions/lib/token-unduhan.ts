// Token unduhan (Milestone 9, dipakai bersama sejak Milestone 11).
//
// - Token: 32 byte acak dari crypto.getRandomValues (256 bit), ditulis sebagai
//   43 huruf base64url. Mustahil ditebak.
// - Database hanya menyimpan SHA-256 dari token (downloads.token_hash). Kalau
//   isi database bocor, hash itu tidak bisa dipakai sebagai link unduhan.
//
// Dipakai oleh functions/api/download.ts (memeriksa token) dan
// functions/api/webhooks/sumopod.ts (membuat token saat pesanan lunas).
// Aturannya sama dengan skrip/db/tandai-lunas-dev.mjs (khusus laptop).

/** Masa berlaku token unduhan: 7 hari sejak pesanan lunas. */
export const MASA_TOKEN_MS = 7 * 24 * 60 * 60 * 1000;
/** Batas unduhan per template per pesanan. */
export const BATAS_UNDUHAN = 5;

export function buatToken(): string {
  const acak = crypto.getRandomValues(new Uint8Array(32));
  let biner = "";
  for (const b of acak) biner += String.fromCharCode(b);
  return btoa(biner).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function hashToken(token: string): Promise<string> {
  const hasil = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(hasil), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

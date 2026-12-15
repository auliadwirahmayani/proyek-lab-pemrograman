// Header keamanan untuk semua balasan /api/* (Milestone 14).
//
// public/_headers hanya berlaku untuk file statis, tidak untuk Functions,
// jadi header yang sama ditempel di sini. Ibarat stempel "rahasia, jangan
// disimpan" yang dicap di setiap surat balasan server.
// Header yang sudah diatur endpoint-nya sendiri (misalnya Cache-Control)
// tidak ditimpa.

const HEADER_API: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "Strict-Transport-Security": "max-age=31536000",
  "X-Robots-Tag": "noindex",
  "Cache-Control": "no-store",
};

export const onRequest: PagesFunction = async ({ next }) => {
  const asli = await next();
  // Salin supaya header bisa diubah (header balasan asli bisa terkunci).
  const balasan = new Response(asli.body, asli);
  for (const [nama, nilai] of Object.entries(HEADER_API)) {
    if (!balasan.headers.has(nama)) balasan.headers.set(nama, nilai);
  }
  return balasan;
};

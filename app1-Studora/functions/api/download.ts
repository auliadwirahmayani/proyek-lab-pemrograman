// GET /api/download?token=... (Milestone 9): mengirim file template yang dibeli.
//
// File disimpan di Workers KV (env.FILES) dengan kunci templates/<slug>.xlsx.
// KV tidak punya alamat publik sama sekali, jadi satu-satunya jalan mengambil
// file adalah lewat fungsi ini. (KV dipakai, bukan R2, karena R2 wajib kartu
// pembayaran; lihat docs/keputusan-teknis.md poin 7.)
//
// Token unduhan:
// - 32 byte acak dari crypto.getRandomValues (256 bit), ditulis sebagai 43 huruf
//   base64url. Mustahil ditebak.
// - Database hanya menyimpan SHA-256 dari token (downloads.token_hash). Kalau
//   isi database bocor, hash itu tidak bisa dipakai sebagai link unduhan.
// - Satu token = satu template dalam satu pesanan.
//
// Syarat file dikirim: token cocok, pesanan berstatus paid, belum lewat
// expires_at, dan download_count masih di bawah max_downloads (default 5).
// Penghitung dinaikkan dengan satu perintah UPDATE yang sekaligus memeriksa
// semua syarat, sehingga dua klik bersamaan tidak bisa melewati batas.
//
// GET /api/download?token=...&cek=1 hanya membalas info (nama template, sisa
// unduhan, batas waktu) tanpa menghitung unduhan; dipakai halaman /unduh/[token].

interface Env {
  DB: D1Database;
  FILES: KVNamespace;
}

interface BarisUnduhan {
  id: string;
  product_slug: string;
  product_name: string;
  max_downloads: number;
  download_count: number;
  expires_at: string;
  status: string;
}

const POLA_TOKEN = /^[A-Za-z0-9_-]{43}$/;
const JENIS_XLSX =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function balas(status: number, isi: unknown) {
  return Response.json(isi, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

/** Alasan penolakan; halaman /unduh memakai "alasan" untuk memilih pesan. */
function tolak(
  status: number,
  alasan: "tidak-berlaku" | "kedaluwarsa" | "batas-habis" | "gangguan",
  pesan: string,
) {
  return balas(status, { ok: false, alasan, pesan });
}

const TIDAK_BERLAKU = () =>
  tolak(
    404,
    "tidak-berlaku",
    "Tautan unduhan tidak berlaku. Periksa lagi tautan di email kamu.",
  );

async function hashToken(token: string): Promise<string> {
  const hasil = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(hasil), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  // Token yang bentuknya salah ditolak tanpa bertanya ke database.
  if (!POLA_TOKEN.test(token)) return TIDAK_BERLAKU();

  const hash = await hashToken(token);
  const baris = await env.DB.prepare(
    `SELECT d.id, d.product_slug, i.product_name, d.max_downloads,
            d.download_count, d.expires_at, o.status
       FROM downloads d
       JOIN orders o ON o.id = d.order_id
       JOIN order_items i ON i.order_id = d.order_id AND i.product_slug = d.product_slug
      WHERE d.token_hash = ?`,
  )
    .bind(hash)
    .first<BarisUnduhan>();

  // Token tidak dikenal atau pesanan belum lunas: pesan yang sama, supaya
  // orang luar tidak bisa membedakan keduanya.
  if (!baris || baris.status !== "paid") return TIDAK_BERLAKU();

  const sekarang = new Date().toISOString();
  const kedaluwarsa = baris.expires_at <= sekarang;
  const sisa = Math.max(0, baris.max_downloads - baris.download_count);

  if (url.searchParams.get("cek") === "1") {
    if (kedaluwarsa) return kedaluwarsaBalas();
    return balas(200, {
      ok: true,
      template: { slug: baris.product_slug, nama: baris.product_name },
      sisaUnduhan: sisa,
      batasUnduhan: baris.max_downloads,
      berlakuSampai: baris.expires_at,
    });
  }

  if (kedaluwarsa) return kedaluwarsaBalas();
  if (sisa === 0) return batasHabisBalas(baris.max_downloads);

  // Naikkan penghitung hanya bila semua syarat masih terpenuhi saat ini juga.
  const naik = await env.DB.prepare(
    `UPDATE downloads
        SET download_count = download_count + 1, last_downloaded_at = ?
      WHERE id = ?
        AND download_count < max_downloads
        AND expires_at > ?
        AND EXISTS (SELECT 1 FROM orders o WHERE o.id = downloads.order_id AND o.status = 'paid')
      RETURNING download_count`,
  )
    .bind(sekarang, baris.id, sekarang)
    .first<{ download_count: number }>();
  if (!naik) return batasHabisBalas(baris.max_downloads);

  const file = await env.FILES.get(
    `templates/${baris.product_slug}.xlsx`,
    "arrayBuffer",
  );
  if (!file) {
    // File belum diunggah: kembalikan jatah unduhan pembeli.
    await env.DB.prepare(
      `UPDATE downloads SET download_count = download_count - 1
        WHERE id = ? AND download_count > 0`,
    )
      .bind(baris.id)
      .run();
    console.error(
      `File templates/${baris.product_slug}.xlsx tidak ada di penyimpanan`,
    );
    return tolak(
      503,
      "gangguan",
      "File sedang tidak bisa diambil. Jatah unduhan kamu tidak berkurang. Coba lagi nanti, ya.",
    );
  }

  const namaFile = `Semestar-${baris.product_name.replace(/[^A-Za-z0-9-]/g, "")}.xlsx`;
  return new Response(file, {
    headers: {
      "Content-Type": JENIS_XLSX,
      "Content-Length": String(file.byteLength),
      "Content-Disposition": `attachment; filename="${namaFile}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
};

function kedaluwarsaBalas() {
  return tolak(
    410,
    "kedaluwarsa",
    "Masa berlaku tautan unduhan ini sudah habis.",
  );
}

function batasHabisBalas(maks: number) {
  return tolak(
    403,
    "batas-habis",
    `Tautan ini sudah dipakai ${maks} kali, batas maksimalnya.`,
  );
}

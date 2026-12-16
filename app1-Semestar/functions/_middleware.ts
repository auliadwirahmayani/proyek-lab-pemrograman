// Pengalihan ke alamat resmi https://semestar.site (Milestone 15).
//
// Ibarat toko yang pindah ruko: papan di alamat lama (semestar.pages.dev)
// bertuliskan "kami pindah ke semestar.site", dan pengunjung langsung diantar
// ke alamat baru dengan jalur yang sama (/template/taskflow/ tetap
// /template/taskflow/). www.semestar.site juga diarahkan ke semestar.site.
//
// Yang TIDAK dialihkan:
// - /api/* : webhook Sumopod (POST) dan panggilan API harus tetap dijawab di
//   alamat mana pun; mengalihkan POST bisa membuat webhook gagal.
// - alamat pratinjau deploy (<kode>.semestar.pages.dev), laptop
//   (127.0.0.1/localhost), dan semestar.site sendiri.
// - selain GET/HEAD.
//
// Catatan biaya: karena file ini ada di akar functions/, SEMUA permintaan
// (termasuk gambar dan CSS) lewat Functions dulu. Paket gratis Cloudflare
// memberi 100.000 permintaan Functions per hari; cukup untuk toko ini
// (docs/keputusan-teknis.md poin 20).

const ALAMAT_RESMI = "https://semestar.site";
const ALAMAT_LAMA = new Set(["semestar.pages.dev", "www.semestar.site"]);

export const onRequest: PagesFunction = async ({ request, next }) => {
  const url = new URL(request.url);
  if (
    ALAMAT_LAMA.has(url.hostname) &&
    (request.method === "GET" || request.method === "HEAD") &&
    !url.pathname.startsWith("/api/")
  ) {
    return new Response(null, {
      status: 301,
      headers: {
        Location: ALAMAT_RESMI + url.pathname + url.search,
        // Alamat lama bisa berisi token (/unduh/<token>): jangan dibocorkan.
        "Referrer-Policy": "no-referrer",
      },
    });
  }
  return next();
};

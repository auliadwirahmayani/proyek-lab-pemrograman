// GET /api/health
// Contoh Pages Function untuk membuktikan bagian server sudah jalan di Cloudflare.
export const onRequestGet: PagesFunction = () => {
  return Response.json({ status: "ok", app: "semestar" });
};

import type { APIRoute } from "astro";
import { produk } from "../data/produk";

// Peta situs untuk mesin pencari (Milestone 15): https://semestar.pages.dev/sitemap.xml
//
// Ibarat daftar isi buku yang diberikan ke Google: halaman mana saja yang
// boleh dan perlu dicari orang. Dibuat otomatis saat build, jadi produk baru
// di products.json langsung ikut masuk.
//
// Yang SENGAJA tidak dimasukkan: keranjang, checkout, cek pesanan, halaman
// pesanan dan unduhan (berisi data pembeli/token), API, dan 404. Halaman
// itu juga diberi noindex dan dilarang di public/robots.txt.

const HALAMAN = [
  "/",
  "/template/",
  ...produk.map((p) => `/template/${p.slug}/`),
  "/kebijakan/",
];

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error("astro.config.mjs: site belum diisi");
  const isi = HALAMAN.map(
    (jalur) => `  <url><loc>${new URL(jalur, site).href}</loc></url>`,
  ).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${isi}
</urlset>
`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};

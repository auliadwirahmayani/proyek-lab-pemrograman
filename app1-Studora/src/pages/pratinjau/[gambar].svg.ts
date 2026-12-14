import type { APIRoute, GetStaticPaths } from "astro";
import { produk, type Produk } from "../../data/produk";
import { paths } from "../../components/ikon";

// Gambar pratinjau SEMENTARA, dibuat otomatis saat build:
// /pratinjau/taskflow-1.svg, /pratinjau/taskflow-2.svg, dan seterusnya.
// Isinya kerangka lembar spreadsheet dengan tulisan "Gambar contoh",
// bukan tangkapan layar asli. Tangkapan layar asli dipasang di Milestone 13:
// taruh file gambarnya di public/pratinjau/ lalu ubah gambarPratinjau()
// di src/data/produk.ts, dan file ini boleh dihapus.

export const getStaticPaths = (() =>
  produk.flatMap((p) =>
    Array.from({ length: p.pratinjau }, (_, i) => ({
      params: { gambar: `${p.slug}-${i + 1}` },
      props: { p, nomor: i + 1 },
    })),
  )) satisfies GetStaticPaths;

const W = 1600;
const H = 1000;

function svg(p: Produk, nomor: number): string {
  const ikon = paths[p.ikon].map((d) => `<path d="${d}"/>`).join("");

  // Garis-garis tabel
  const baris: string[] = [];
  for (let y = 250; y <= 820; y += 57) {
    baris.push(`<line x1="120" y1="${y}" x2="1480" y2="${y}"/>`);
  }
  for (const x of [380, 760, 1120]) {
    baris.push(`<line x1="${x}" y1="193" x2="${x}" y2="820"/>`);
  }

  // Tab lembar di bawah, yang aktif berwarna kuning
  const tab = Array.from({ length: p.pratinjau }, (_, i) => {
    const x = 120 + i * 230;
    const aktif = i + 1 === nomor;
    return `<rect x="${x}" y="842" width="214" height="56" rx="10" fill="${aktif ? "#FFCD1C" : "#FFFFFF"}" stroke="#111" stroke-width="4"/>
<text x="${x + 107}" y="879" text-anchor="middle" font-size="26" font-weight="700" fill="#111">Lembar ${i + 1}</text>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif">
<rect width="${W}" height="${H}" fill="#EEF2FF"/>
<rect x="80" y="70" width="1440" height="860" rx="24" fill="#FFFFFF" stroke="#111" stroke-width="4"/>
<path d="M80 94a24 24 0 0 1 24-24h1392a24 24 0 0 1 24 24v99H80z" fill="#1E3FC7"/>
<g transform="translate(120 104) scale(2.6)" fill="none" stroke="#FFCD1C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ikon}</g>
<text x="200" y="150" font-size="44" font-weight="800" fill="#FFFFFF">${p.nama}</text>
<text x="1480" y="150" text-anchor="end" font-size="30" fill="#DCE3FF">Lembar ${nomor}</text>
<rect x="120" y="193" width="1360" height="57" fill="#EEF2FF"/>
<g stroke="#A1A1AA" stroke-width="2">${baris.join("")}</g>
<rect x="400" y="430" width="800" height="150" rx="16" fill="#FFFFFF" stroke="#111" stroke-width="4"/>
<text x="800" y="495" text-anchor="middle" font-size="40" font-weight="800" fill="#111">Gambar contoh</text>
<text x="800" y="545" text-anchor="middle" font-size="28" fill="#3F3F46">Tangkapan layar asli menyusul</text>
${tab}
</svg>`;
}

export const GET: APIRoute = ({ props }) => {
  const { p, nomor } = props as { p: Produk; nomor: number };
  return new Response(svg(p, nomor), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
  });
};

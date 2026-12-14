import data from "./products.json";
import { paths, type NamaIkon } from "../components/ikon";

// Daftar template ada di products.json (cukup ubah di sana).
// File ini hanya membaca dan memeriksa data itu, plus fungsi bantu.
// - Urutan di products.json = urutan tampil.
// - "siapDijual": false → tampil dengan label "Segera hadir", tanpa tombol beli.
// - "pratinjau": jumlah gambar pratinjau (lembar) di halaman detail.
// StudyFlow dan Student Bundle belum dimasukkan sampai siap ditampilkan.
// Harga GradeFlow dan MoneyFlow masih sementara (belum diputuskan pemilik).

export interface Produk {
  slug: string;
  nama: string;
  /** Satu kalimat pendek untuk kartu produk. */
  ringkas: string;
  /** Penjelasan lebih panjang untuk halaman detail. */
  deskripsi: string;
  /** Harga dalam rupiah. */
  harga: number;
  ikon: NamaIkon;
  siapDijual: boolean;
  pratinjau: number;
}

export interface GambarPratinjau {
  src: string;
  alt: string;
  label: string;
}

// Pemeriksaan saat build: kalau products.json salah isi, build berhenti
// dengan pesan yang jelas, bukan menampilkan halaman rusak.
function periksa(daftar: typeof data): Produk[] {
  const slugTerpakai = new Set<string>();
  return daftar.map((p) => {
    if (!/^[a-z0-9-]+$/.test(p.slug)) {
      throw new Error(
        `products.json: slug "${p.slug}" hanya boleh huruf kecil, angka, dan tanda -`,
      );
    }
    if (slugTerpakai.has(p.slug)) {
      throw new Error(`products.json: slug "${p.slug}" dipakai dua kali`);
    }
    slugTerpakai.add(p.slug);
    if (!(p.ikon in paths)) {
      throw new Error(
        `products.json: ikon "${p.ikon}" (${p.slug}) tidak ada di ikon.ts`,
      );
    }
    if (!Number.isInteger(p.harga) || p.harga <= 0) {
      throw new Error(
        `products.json: harga ${p.slug} harus bilangan bulat rupiah`,
      );
    }
    return { ...p, ikon: p.ikon as NamaIkon };
  });
}

export const produk: Produk[] = periksa(data);

/** Gambar pratinjau sementara (gambar contoh, bukan tangkapan layar asli). */
export function gambarPratinjau(p: Produk): GambarPratinjau[] {
  return Array.from({ length: p.pratinjau }, (_, i) => ({
    src: `/pratinjau/${p.slug}-${i + 1}.svg`,
    alt: `Gambar contoh ${p.nama} lembar ${i + 1}. Tangkapan layar asli menyusul.`,
    label: `Lembar ${i + 1}`,
  }));
}

/** 15000 → "Rp 15.000" */
export function formatRupiah(angka: number): string {
  return `Rp ${angka.toLocaleString("id-ID")}`;
}

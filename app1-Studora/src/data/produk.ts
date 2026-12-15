import data from "./products.json";
import { paths, type NamaIkon } from "../components/ikon";

// Daftar template ada di products.json (cukup ubah di sana).
// File ini hanya membaca dan memeriksa data itu, plus fungsi bantu.
// - Urutan di products.json = urutan tampil.
// - "siapDijual": false → tampil dengan label "Segera hadir", tanpa tombol beli.
// - "sampul": nomor lembar (mulai 1) yang gambarnya dipakai di kartu produk
//   dan tampil pertama di halaman detail.
// - "lembar": daftar lembar (sheet) di file template, sesuai urutan di file.
//   Setiap lembar punya gambar pratinjau public/pratinjau/<slug>-<n>.webp
//   (foto lembar asli dari Excel, Milestone 13).
// StudyFlow dan Student Bundle belum dimasukkan sampai siap ditampilkan.
// Harga ketiga template Rp 15.000 (keputusan pemilik, Milestone 13).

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
  /** Nomor lembar (mulai 1) untuk gambar sampul. */
  sampul: number;
  lembar: Lembar[];
}

export interface Lembar {
  nama: string;
  /** Satu kalimat: apa isi dan guna lembar ini. */
  isi: string;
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
    if (p.lembar.length === 0) {
      throw new Error(`products.json: ${p.slug} belum punya daftar lembar`);
    }
    if (
      !Number.isInteger(p.sampul) ||
      p.sampul < 1 ||
      p.sampul > p.lembar.length
    ) {
      throw new Error(
        `products.json: sampul ${p.slug} harus nomor lembar 1–${p.lembar.length}`,
      );
    }
    return { ...p, ikon: p.ikon as NamaIkon };
  });
}

export const produk: Produk[] = periksa(data);

/** Gambar pratinjau: foto setiap lembar template (public/pratinjau/). */
export function gambarPratinjau(p: Produk): GambarPratinjau[] {
  return p.lembar.map((l, i) => ({
    src: `/pratinjau/${p.slug}-${i + 1}.webp`,
    alt: `Lembar ${l.nama} pada template ${p.nama}. ${l.isi}`,
    label: l.nama,
  }));
}

/** 15000 → "Rp 15.000" */
export function formatRupiah(angka: number): string {
  return `Rp ${angka.toLocaleString("id-ID")}`;
}

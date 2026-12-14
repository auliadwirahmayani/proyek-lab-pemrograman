import type { NamaIkon } from "../components/ikon";

// Daftar template yang dijual. Urutan di sini = urutan tampil.
// StudyFlow dan Student Bundle belum ditampilkan sampai siap dijual.
// Harga GradeFlow dan MoneyFlow masih sementara (belum diputuskan pemilik).

export interface Produk {
  slug: string;
  nama: string;
  ringkas: string;
  /** Harga dalam rupiah. */
  harga: number;
  ikon: NamaIkon;
}

export const produk: Produk[] = [
  {
    slug: "taskflow",
    nama: "TaskFlow",
    ringkas: "Catat tugas setiap mata kuliah, tenggat, dan statusnya.",
    harga: 15000,
    ikon: "daftar-centang",
  },
  {
    slug: "gradeflow",
    nama: "GradeFlow",
    ringkas: "Hitung IPK dan pantau nilai setiap semester.",
    harga: 15000,
    ikon: "toga",
  },
  {
    slug: "moneyflow",
    nama: "MoneyFlow",
    ringkas: "Catat uang saku dan pengeluaran bulanan.",
    harga: 15000,
    ikon: "dompet",
  },
];

/** 15000 → "Rp 15.000" */
export function formatRupiah(angka: number): string {
  return `Rp ${angka.toLocaleString("id-ID")}`;
}

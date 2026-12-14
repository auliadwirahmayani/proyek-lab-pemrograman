// Penyimpan keranjang (Milestone 7), dipakai oleh script di browser.
//
// Isi keranjang disimpan di localStorage browser pembeli, jadi tetap ada
// setelah halaman di-refresh atau ditutup. Yang disimpan hanya daftar slug
// (misalnya ["taskflow", "gradeflow"]), bukan harga: harga selalu dibaca
// dari products.json. Produk digital, jadi setiap template paling banyak 1.
//
// Tidak memakai Zustand: keranjang hanya berisi beberapa slug, dan
// localStorage + satu event sudah cukup. Total di browser hanya tampilan;
// harga resmi dihitung ulang di server mulai Milestone 8.

import data from "../../data/products.json";

const KUNCI = "semestar-keranjang";
/** Event di window setiap kali isi keranjang berubah. */
export const EVENT_BERUBAH = "keranjang:berubah";

// Hanya template yang ada di products.json dan siap dijual yang dihitung.
// Slug lain (misalnya produk yang ditarik lagi) diabaikan.
const SLUG_SAH = new Set(data.filter((p) => p.siapDijual).map((p) => p.slug));

function baca(): string[] {
  try {
    const mentah: unknown = JSON.parse(localStorage.getItem(KUNCI) ?? "[]");
    if (!Array.isArray(mentah)) return [];
    // Buang isi aneh (misalnya diubah manual) dan slug dobel.
    const slug = mentah.filter(
      (s): s is string => typeof s === "string" && SLUG_SAH.has(s),
    );
    return [...new Set(slug)];
  } catch {
    // localStorage diblokir atau isinya bukan JSON: anggap keranjang kosong.
    return [];
  }
}

function simpan(slug: string[]) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(slug));
  } catch {
    // Mode privat yang memblokir penyimpanan: keranjang tidak tersimpan.
  }
  window.dispatchEvent(new CustomEvent(EVENT_BERUBAH));
}

/** Daftar slug di keranjang, urut sesuai waktu dimasukkan. */
export function isiKeranjang(): string[] {
  return baca();
}

export function tambahKeKeranjang(slug: string) {
  if (!SLUG_SAH.has(slug)) return;
  const isi = baca();
  if (!isi.includes(slug)) simpan([...isi, slug]);
}

export function hapusDariKeranjang(slug: string) {
  simpan(baca().filter((s) => s !== slug));
}

/** Jalankan `fn` sekarang dan setiap kali keranjang berubah (juga dari tab lain). */
export function pantauKeranjang(fn: (isi: string[]) => void) {
  const jalankan = () => fn(baca());
  window.addEventListener(EVENT_BERUBAH, jalankan);
  window.addEventListener("storage", (e) => {
    if (e.key === KUNCI || e.key === null) jalankan();
  });
  // Kembali lewat tombol Back (halaman dari cache): baca ulang.
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) jalankan();
  });
  jalankan();
}

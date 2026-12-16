// Garis ikon untuk Icon.astro (viewBox 24×24).

export const paths = {
  "daftar-centang": [
    "M3 6.5l1.5 1.5 3-3",
    "M3 13.5l1.5 1.5 3-3",
    "M11 6.5h10",
    "M11 13.5h10",
    "M11 19.5h10",
    "M4 19.5h3",
  ],
  toga: [
    "M2 9.5 12 5l10 4.5-10 4.5z",
    "M6 11.3V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.7",
    "M22 9.5v5",
  ],
  dompet: [
    "M19 7V5.5A1.5 1.5 0 0 0 17.5 4H5a2 2 0 0 0 0 4h14a1 1 0 0 1 1 1v3",
    "M3 6v12a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3",
    "M21 12v4h-4a2 2 0 0 1 0-4z",
  ],
  tas: ["M5 7h14l-1 13H6z", "M9 10V6a3 3 0 0 1 6 0v4"],
  menu: ["M4 6h16", "M4 12h16", "M4 18h16"],
  tutup: ["M6 6l12 12", "M18 6 6 18"],
  cari: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M16 16l4.5 4.5"],
  "panah-bawah": ["M12 5v14", "M6 13l6 6 6-6"],
  "panah-kiri": ["M19 12H5", "M11 6l-6 6 6 6"],
  "panah-kanan": ["M5 12h14", "M13 6l6 6-6 6"],
  // Tempat sampah (keranjang: Hapus)
  sampah: [
    "M4 7h16",
    "M9 7V4h6v3",
    "M6 7l1 13h10l1-13",
    "M10 11v6",
    "M14 11v6",
  ],
  // Lingkaran tanda seru (pesan galat di form)
  galat: [
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    "M12 7.5v5.5",
    "M12 16.5v.01",
  ],
  jeda: ["M8 5v14", "M16 5v14"],
  putar: ["M7 4.5v15l12-7.5z"],
  kisi: ["M4 4h6v6H4z", "M14 4h6v6h-6z", "M4 14h6v6H4z", "M14 14h6v6h-6z"],
  "daftar-angka": [
    "M10 6h11",
    "M10 12h11",
    "M10 18h11",
    "M4 4.5 5 4v5",
    "M3.5 15h3L3.5 19h3",
  ],
  // Berkas spreadsheet (halaman detail: format file)
  berkas: [
    "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z",
    "M14 3v5h5",
    "M9 13h6",
    "M9 17h6",
    "M12 11v8",
  ],
  // Kode QR (halaman detail: bayar QRIS)
  qr: [
    "M4 4h6v6H4z",
    "M14 4h6v6h-6z",
    "M4 14h6v6H4z",
    "M14 14h2v2h-2z",
    "M18 18h2v2h-2z",
    "M14 20h2",
    "M20 14v2",
  ],
  surat: ["M3 6h18v12H3z", "m3 7 9 6 9-6"],
} as const;

export type NamaIkon = keyof typeof paths;

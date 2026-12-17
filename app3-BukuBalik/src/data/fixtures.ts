/**
 * Data demo BukuBalik.
 *
 * Semua data di file ini adalah DATA DEMO (ditandai `isDemo: true`). Modul ini
 * menjadi satu-satunya sumber data untuk milestone 1, sehingga milestone
 * berikutnya cukup mengganti fungsi-fungsi di `src/lib/catalog.ts` dengan
 * kueri ke database tanpa mengubah komponen UI.
 */

export type CategoryId =
  | 'teknik-sains'
  | 'kedokteran'
  | 'ekonomi-bisnis'
  | 'hukum'
  | 'ilmu-komputer'
  | 'psikologi'
  | 'matematika-statistika'
  | 'sosial-politik'
  | 'bahasa-sastra'

export type Condition = 'seperti-baru' | 'baik' | 'cukup'
export type ListingType = 'jual' | 'tukar' | 'jual-tukar'

export interface Category {
  id: CategoryId
  name: string
  short: string
  description: string
  faculty: string
}

export interface CoverStyle {
  bg: string
  fg: string
  accent: string
  motif: 'grid' | 'rings' | 'bars' | 'wave' | 'dots' | 'diagonal'
}

export interface Seller {
  id: string
  name: string
  campus: string
  major: string
  city: string
  joined: string
  rating: number
  reviews: number
  responseTime: string
  isDemo: boolean
}

export interface Book {
  id: string
  title: string
  subtitle?: string
  author: string
  publisher: string
  edition?: string
  year: number
  isbn?: string
  category: CategoryId
  condition: Condition
  price: number
  originalPrice?: number
  listingType: ListingType
  exchangeWish?: string
  city: string
  campus: string
  sellerId: string
  description: string
  conditionNotes: string
  postedAt: string
  views: number
  saves: number
  cover: CoverStyle
  /** URL gambar yang diunggah pengguna (data URL di mode demo). */
  imageUrl?: string
  /** Nomor WhatsApp penjual (format 62…). Tidak diisi pada listing demo. */
  whatsapp?: string
  status?: 'aktif' | 'terjual'
  isDemo: boolean
}

export const categories: Category[] = [
  {
    id: 'teknik-sains',
    name: 'Teknik & Sains',
    short: 'Teknik',
    description: 'Fisika, kimia, mekanika, dan rekayasa.',
    faculty: 'Fakultas Teknik · MIPA',
  },
  {
    id: 'kedokteran',
    name: 'Kedokteran & Kesehatan',
    short: 'Kedokteran',
    description: 'Anatomi, farmakologi, keperawatan.',
    faculty: 'Fakultas Kedokteran',
  },
  {
    id: 'ekonomi-bisnis',
    name: 'Ekonomi & Bisnis',
    short: 'Ekonomi',
    description: 'Akuntansi, manajemen, ekonomi makro.',
    faculty: 'Fakultas Ekonomi & Bisnis',
  },
  {
    id: 'hukum',
    name: 'Hukum',
    short: 'Hukum',
    description: 'Hukum perdata, pidana, tata negara.',
    faculty: 'Fakultas Hukum',
  },
  {
    id: 'ilmu-komputer',
    name: 'Ilmu Komputer',
    short: 'Komputer',
    description: 'Algoritma, basis data, pemrograman.',
    faculty: 'Fasilkom · Informatika',
  },
  {
    id: 'psikologi',
    name: 'Psikologi',
    short: 'Psikologi',
    description: 'Perkembangan, klinis, sosial.',
    faculty: 'Fakultas Psikologi',
  },
  {
    id: 'matematika-statistika',
    name: 'Matematika & Statistika',
    short: 'Matematika',
    description: 'Kalkulus, aljabar, metode statistik.',
    faculty: 'MIPA · Statistika',
  },
  {
    id: 'sosial-politik',
    name: 'Sosial & Politik',
    short: 'Sospol',
    description: 'Ilmu politik, sosiologi, metodologi.',
    faculty: 'FISIP',
  },
  {
    id: 'bahasa-sastra',
    name: 'Bahasa & Sastra',
    short: 'Bahasa',
    description: 'Linguistik, tata bahasa, sastra.',
    faculty: 'Fakultas Ilmu Budaya',
  },
]

export const conditions: Record<
  Condition,
  { label: string; description: string }
> = {
  'seperti-baru': {
    label: 'Seperti Baru',
    description: 'Tanpa coretan, sampul mulus, jilid kuat.',
  },
  baik: {
    label: 'Baik',
    description: 'Sedikit tanda pemakaian, semua halaman lengkap.',
  },
  cukup: {
    label: 'Cukup',
    description: 'Ada stabilo/catatan, tetap layak dipakai belajar.',
  },
}

export const listingTypes: Record<ListingType, string> = {
  jual: 'Dijual',
  tukar: 'Tukar',
  'jual-tukar': 'Jual / Tukar',
}

export const CURRENT_USER_ID = 'demo-alya'

export const sellers: Seller[] = [
  {
    id: CURRENT_USER_ID,
    name: 'Alya Kusumawardani',
    campus: 'Universitas Indonesia',
    major: 'Ilmu Ekonomi, angkatan 2023',
    city: 'Depok',
    joined: '2026-02-11',
    rating: 4.9,
    reviews: 14,
    responseTime: '± 1 jam',
    isDemo: true,
  },
  {
    id: 'demo-nadia',
    name: 'Nadia Rahmawati',
    campus: 'Universitas Airlangga',
    major: 'Pendidikan Dokter, angkatan 2021',
    city: 'Surabaya',
    joined: '2025-08-03',
    rating: 4.8,
    reviews: 37,
    responseTime: '± 2 jam',
    isDemo: true,
  },
  {
    id: 'demo-bagas',
    name: 'Bagas Prasetyo',
    campus: 'Institut Teknologi Bandung',
    major: 'Teknik Informatika, angkatan 2022',
    city: 'Bandung',
    joined: '2025-11-19',
    rating: 4.7,
    reviews: 22,
    responseTime: '± 30 menit',
    isDemo: true,
  },
  {
    id: 'demo-sekar',
    name: 'Sekar Ayu Larasati',
    campus: 'Universitas Gadjah Mada',
    major: 'Ilmu Hukum, angkatan 2020',
    city: 'Yogyakarta',
    joined: '2025-05-27',
    rating: 5.0,
    reviews: 41,
    responseTime: '± 3 jam',
    isDemo: true,
  },
  {
    id: 'demo-rizky',
    name: 'Rizky Maulana Hakim',
    campus: 'Institut Teknologi Sepuluh Nopember',
    major: 'Teknik Kimia, angkatan 2022',
    city: 'Surabaya',
    joined: '2026-01-08',
    rating: 4.6,
    reviews: 9,
    responseTime: '± 4 jam',
    isDemo: true,
  },
  {
    id: 'demo-putri',
    name: 'Putri Anggraini Siregar',
    campus: 'Universitas Sumatera Utara',
    major: 'Manajemen, angkatan 2021',
    city: 'Medan',
    joined: '2025-09-14',
    rating: 4.9,
    reviews: 28,
    responseTime: '± 1 jam',
    isDemo: true,
  },
  {
    id: 'demo-kadek',
    name: 'Kadek Wulan Pratiwi',
    campus: 'Universitas Brawijaya',
    major: 'Psikologi, angkatan 2022',
    city: 'Malang',
    joined: '2026-03-02',
    rating: 4.8,
    reviews: 16,
    responseTime: '± 2 jam',
    isDemo: true,
  },
]

export const books: Book[] = [
  {
    id: 'kalkulus-purcell-jilid-1',
    title: 'Kalkulus Jilid 1',
    author: 'Edwin J. Purcell, Dale Varberg',
    publisher: 'Erlangga',
    edition: 'Edisi 9',
    year: 2010,
    isbn: '978-979-015-190-5',
    category: 'matematika-statistika',
    condition: 'seperti-baru',
    price: 87500,
    originalPrice: 165000,
    listingType: 'jual',
    city: 'Depok',
    campus: 'Universitas Indonesia',
    sellerId: CURRENT_USER_ID,
    description:
      'Buku wajib Kalkulus 1 untuk mahasiswa tahun pertama. Dipakai satu semester saja, lalu saya simpan di rak. Cocok untuk MPKT dan Kalkulus Dasar di hampir semua fakultas teknik dan MIPA.',
    conditionNotes:
      'Sampul plastik masih terpasang, tidak ada coretan. Ujung halaman 1–12 sedikit menguning.',
    postedAt: '2026-12-14',
    views: 214,
    saves: 18,
    cover: { bg: '#172554', fg: '#ffffff', accent: '#60a5fa', motif: 'wave' },
    isDemo: true,
  },
  {
    id: 'anatomi-klinis-snell',
    title: 'Anatomi Klinis Berdasarkan Sistem',
    author: 'Richard S. Snell',
    publisher: 'EGC',
    year: 2012,
    isbn: '978-979-044-205-8',
    category: 'kedokteran',
    condition: 'baik',
    price: 245000,
    originalPrice: 420000,
    listingType: 'jual-tukar',
    exchangeWish: 'Farmakologi dan Terapi (FKUI) atau Fisiologi Guyton',
    city: 'Surabaya',
    campus: 'Universitas Airlangga',
    sellerId: 'demo-nadia',
    description:
      'Referensi anatomi untuk blok muskuloskeletal sampai neurologi. Ilustrasi berwarna lengkap. Saya sudah lulus preklinik, jadi ingin buku ini dipakai adik tingkat.',
    conditionNotes:
      'Ada stabilo kuning tipis di bab 2 dan 5. Jilid kuat, tidak ada halaman lepas.',
    postedAt: '2026-12-12',
    views: 389,
    saves: 42,
    cover: { bg: '#7f1d1d', fg: '#fff7ed', accent: '#fca5a5', motif: 'rings' },
    isDemo: true,
  },
  {
    id: 'pengantar-ekonomi-makro-mankiw',
    title: 'Pengantar Ekonomi Makro',
    author: 'N. Gregory Mankiw',
    publisher: 'Salemba Empat',
    edition: 'Edisi 7',
    year: 2018,
    category: 'ekonomi-bisnis',
    condition: 'baik',
    price: 118000,
    originalPrice: 210000,
    listingType: 'jual',
    city: 'Yogyakarta',
    campus: 'Universitas Gadjah Mada',
    sellerId: 'demo-sekar',
    description:
      'Terjemahan resmi Principles of Macroeconomics. Dipakai di mata kuliah Pengantar Ekonomi Makro semester 2. Penjelasannya runtut dan banyak contoh kasus Indonesia di catatan pinggir saya.',
    conditionNotes:
      'Catatan pensil rapi di beberapa bab, bisa dihapus. Sampul sedikit tertekuk di pojok.',
    postedAt: '2026-12-10',
    views: 176,
    saves: 11,
    cover: { bg: '#0f766e', fg: '#f0fdfa', accent: '#5eead4', motif: 'bars' },
    isDemo: true,
  },
  {
    id: 'algoritma-pemrograman-munir',
    title: 'Algoritma dan Pemrograman',
    subtitle: 'dalam Bahasa Pascal, C, dan C++',
    author: 'Rinaldi Munir',
    publisher: 'Informatika Bandung',
    edition: 'Edisi 6',
    year: 2016,
    category: 'ilmu-komputer',
    condition: 'baik',
    price: 72000,
    originalPrice: 125000,
    listingType: 'jual-tukar',
    exchangeWish: 'Buku Basis Data atau Sistem Operasi',
    city: 'Bandung',
    campus: 'Institut Teknologi Bandung',
    sellerId: 'demo-bagas',
    description:
      'Buku legendaris untuk Dasar Pemrograman di ITB. Lengkap dengan notasi algoritmik dan latihan soal. Sangat membantu untuk persiapan UTS.',
    conditionNotes: 'Beberapa latihan sudah dikerjakan dengan pensil.',
    postedAt: '2026-12-15',
    views: 251,
    saves: 29,
    cover: { bg: '#1e293b', fg: '#e2e8f0', accent: '#38bdf8', motif: 'grid' },
    isDemo: true,
  },
  {
    id: 'psikologi-perkembangan-hurlock',
    title: 'Psikologi Perkembangan',
    subtitle: 'Suatu Pendekatan Sepanjang Rentang Kehidupan',
    author: 'Elizabeth B. Hurlock',
    publisher: 'Erlangga',
    edition: 'Edisi 5',
    year: 2017,
    category: 'psikologi',
    condition: 'seperti-baru',
    price: 89000,
    originalPrice: 150000,
    listingType: 'jual',
    city: 'Malang',
    campus: 'Universitas Brawijaya',
    sellerId: 'demo-kadek',
    description:
      'Buku pegangan Psikologi Perkembangan dari masa prenatal hingga usia lanjut. Dibeli baru semester lalu, ternyata dosen memakai modul sendiri.',
    conditionNotes: 'Mulus seperti baru, hanya dibuka beberapa kali.',
    postedAt: '2026-12-13',
    views: 98,
    saves: 7,
    cover: { bg: '#a16207', fg: '#fffbeb', accent: '#fde68a', motif: 'dots' },
    isDemo: true,
  },
  {
    id: 'fisika-dasar-halliday',
    title: 'Fisika Dasar Jilid 1',
    author: 'David Halliday, Robert Resnick, Jearl Walker',
    publisher: 'Erlangga',
    edition: 'Edisi 7',
    year: 2010,
    category: 'teknik-sains',
    condition: 'baik',
    price: 108000,
    originalPrice: 185000,
    listingType: 'jual-tukar',
    exchangeWish: 'Fisika Dasar Jilid 2',
    city: 'Bandung',
    campus: 'Institut Teknologi Bandung',
    sellerId: 'demo-bagas',
    description:
      'Mekanika, gelombang, dan termodinamika. Wajib untuk Fisika Dasar 1 TPB. Saya cari Jilid 2 kalau ada yang mau tukar.',
    conditionNotes:
      'Sampul agak pudar karena sinar matahari, isi bersih tanpa coretan.',
    postedAt: '2026-12-08',
    views: 167,
    saves: 15,
    cover: { bg: '#1d4ed8', fg: '#eff6ff', accent: '#fbbf24', motif: 'diagonal' },
    isDemo: true,
  },
  {
    id: 'akuntansi-keuangan-menengah-kieso',
    title: 'Akuntansi Keuangan Menengah',
    subtitle: 'Intermediate Accounting, IFRS Edition',
    author: 'Donald E. Kieso, Jerry J. Weygandt, Terry D. Warfield',
    publisher: 'Salemba Empat',
    edition: 'Volume 1',
    year: 2017,
    category: 'ekonomi-bisnis',
    condition: 'baik',
    price: 176000,
    originalPrice: 335000,
    listingType: 'jual',
    city: 'Jakarta Selatan',
    campus: 'Universitas Indonesia',
    sellerId: CURRENT_USER_ID,
    description:
      'Pegangan wajib AKM 1 dan 2. Sudah lengkap dengan catatan rangkuman PSAK di halaman belakang tiap bab.',
    conditionNotes: 'Stabilo hijau di bagian definisi, halaman lengkap.',
    postedAt: '2026-12-02',
    views: 143,
    saves: 13,
    cover: { bg: '#14532d', fg: '#f0fdf4', accent: '#86efac', motif: 'bars' },
    isDemo: true,
  },
  {
    id: 'statistika-untuk-penelitian-sugiyono',
    title: 'Statistika untuk Penelitian',
    author: 'Prof. Dr. Sugiyono',
    publisher: 'Alfabeta',
    year: 2019,
    category: 'matematika-statistika',
    condition: 'seperti-baru',
    price: 54000,
    originalPrice: 89000,
    listingType: 'jual',
    city: 'Bogor',
    campus: 'IPB University',
    sellerId: 'demo-rizky',
    description:
      'Buku andalan untuk skripsi kuantitatif: uji normalitas, regresi, sampai analisis jalur. Skripsi saya sudah selesai, semoga bermanfaat untuk yang sedang menyusun.',
    conditionNotes: 'Bersih, tidak ada coretan.',
    postedAt: '2026-12-11',
    views: 302,
    saves: 34,
    cover: { bg: '#4338ca', fg: '#eef2ff', accent: '#c7d2fe', motif: 'grid' },
    isDemo: true,
  },
  {
    id: 'metode-penelitian-sugiyono',
    title: 'Metode Penelitian Kuantitatif, Kualitatif, dan R&D',
    author: 'Prof. Dr. Sugiyono',
    publisher: 'Alfabeta',
    year: 2020,
    category: 'sosial-politik',
    condition: 'baik',
    price: 61500,
    originalPrice: 110000,
    listingType: 'tukar',
    exchangeWish: 'Dasar-Dasar Ilmu Politik (Miriam Budiardjo)',
    city: 'Makassar',
    campus: 'Universitas Hasanuddin',
    sellerId: 'demo-sekar',
    description:
      'Rujukan metodologi yang dipakai lintas jurusan. Saya hanya ingin menukar, tidak dijual. Bisa COD di sekitar kampus Tamalanrea.',
    conditionNotes: 'Ada catatan bolpoin di bab 3 dan 4.',
    postedAt: '2026-12-06',
    views: 121,
    saves: 9,
    cover: { bg: '#334155', fg: '#f8fafc', accent: '#fda4af', motif: 'rings' },
    isDemo: true,
  },
  {
    id: 'farmakologi-terapi-fkui',
    title: 'Farmakologi dan Terapi',
    author: 'Departemen Farmakologi dan Terapeutik FKUI',
    publisher: 'Badan Penerbit FKUI',
    edition: 'Edisi 6',
    year: 2016,
    category: 'kedokteran',
    condition: 'cukup',
    price: 148000,
    originalPrice: 260000,
    listingType: 'jual',
    city: 'Jakarta Pusat',
    campus: 'Universitas Indonesia',
    sellerId: 'demo-nadia',
    description:
      'Buku merah legendaris untuk blok farmakologi. Isi lengkap dan masih sangat relevan untuk persiapan UKMPPD.',
    conditionNotes:
      'Banyak stabilo dan catatan kecil di margin. Sampul ada sobekan kecil di punggung buku.',
    postedAt: '2026-11-29',
    views: 278,
    saves: 31,
    cover: { bg: '#991b1b', fg: '#fef2f2', accent: '#fecaca', motif: 'bars' },
    isDemo: true,
  },
  {
    id: 'kimia-dasar-chang',
    title: 'Kimia Dasar: Konsep-Konsep Inti',
    author: 'Raymond Chang',
    publisher: 'Erlangga',
    edition: 'Edisi 3, Jilid 1',
    year: 2005,
    category: 'teknik-sains',
    condition: 'baik',
    price: 93000,
    originalPrice: 160000,
    listingType: 'jual',
    city: 'Surabaya',
    campus: 'Institut Teknologi Sepuluh Nopember',
    sellerId: 'demo-rizky',
    description:
      'Stoikiometri, termokimia, dan ikatan kimia dijelaskan dengan bahasa yang mudah. Dipakai di Kimia Dasar TPB ITS.',
    conditionNotes: 'Kertas sedikit menguning, tidak ada halaman hilang.',
    postedAt: '2026-12-09',
    views: 88,
    saves: 6,
    cover: { bg: '#0e7490', fg: '#ecfeff', accent: '#fde047', motif: 'dots' },
    isDemo: true,
  },
  {
    id: 'pokok-pokok-hukum-perdata-subekti',
    title: 'Pokok-Pokok Hukum Perdata',
    author: 'Prof. R. Subekti, S.H.',
    publisher: 'Intermasa',
    year: 2003,
    category: 'hukum',
    condition: 'cukup',
    price: 43000,
    originalPrice: 75000,
    listingType: 'jual-tukar',
    exchangeWish: 'Ilmu Hukum karya Satjipto Rahardjo',
    city: 'Yogyakarta',
    campus: 'Universitas Gadjah Mada',
    sellerId: 'demo-sekar',
    description:
      'Buku klasik untuk Hukum Perdata semester 3. Ringkas tapi padat, sering jadi rujukan ujian lisan.',
    conditionNotes: 'Cetakan lama, kertas menguning, banyak garis bawah pensil.',
    postedAt: '2026-11-25',
    views: 64,
    saves: 5,
    cover: { bg: '#3f2a14', fg: '#fef3c7', accent: '#d97706', motif: 'diagonal' },
    isDemo: true,
  },
  {
    id: 'dasar-dasar-ilmu-politik-budiardjo',
    title: 'Dasar-Dasar Ilmu Politik',
    author: 'Prof. Miriam Budiardjo',
    publisher: 'Gramedia Pustaka Utama',
    edition: 'Edisi Revisi',
    year: 2018,
    category: 'sosial-politik',
    condition: 'seperti-baru',
    price: 76000,
    originalPrice: 128000,
    listingType: 'jual',
    city: 'Depok',
    campus: 'Universitas Indonesia',
    sellerId: CURRENT_USER_ID,
    description:
      'Pengantar wajib FISIP. Konsep negara, kekuasaan, demokrasi, dan partai politik. Saya pindah jurusan jadi buku ini tidak terpakai.',
    conditionNotes: 'Mulus, bebas coretan.',
    postedAt: '2026-12-15',
    views: 57,
    saves: 4,
    cover: { bg: '#9a3412', fg: '#fff7ed', accent: '#fdba74', motif: 'wave' },
    isDemo: true,
  },
  {
    id: 'tata-bahasa-baku-bahasa-indonesia',
    title: 'Tata Bahasa Baku Bahasa Indonesia',
    author: 'Hasan Alwi, Soenjono Dardjowidjojo, dkk.',
    publisher: 'Balai Pustaka',
    edition: 'Edisi Keempat',
    year: 2017,
    category: 'bahasa-sastra',
    condition: 'baik',
    price: 49500,
    originalPrice: 95000,
    listingType: 'jual',
    city: 'Padang',
    campus: 'Universitas Andalas',
    sellerId: 'demo-putri',
    description:
      'Rujukan resmi tata bahasa Indonesia untuk mahasiswa Sastra Indonesia dan Pendidikan Bahasa. Cocok untuk penulisan karya ilmiah.',
    conditionNotes: 'Beberapa halaman ditandai sticky notes, mudah dilepas.',
    postedAt: '2026-12-04',
    views: 73,
    saves: 8,
    cover: { bg: '#831843', fg: '#fdf2f8', accent: '#f9a8d4', motif: 'rings' },
    isDemo: true,
  },
  {
    id: 'manajemen-pemasaran-kotler',
    title: 'Manajemen Pemasaran',
    author: 'Philip Kotler, Kevin Lane Keller',
    publisher: 'Erlangga',
    edition: 'Edisi 13, Jilid 1',
    year: 2009,
    category: 'ekonomi-bisnis',
    condition: 'baik',
    price: 127000,
    originalPrice: 215000,
    listingType: 'jual',
    city: 'Medan',
    campus: 'Universitas Sumatera Utara',
    sellerId: 'demo-putri',
    description:
      'Buku pegangan mata kuliah Manajemen Pemasaran. Studi kasus brand global dan konsep STP yang sering keluar di UAS.',
    conditionNotes: 'Sedikit lecet di sampul belakang, isi bersih.',
    postedAt: '2026-12-07',
    views: 132,
    saves: 12,
    cover: { bg: '#0c4a6e', fg: '#f0f9ff', accent: '#f472b6', motif: 'dots' },
    isDemo: true,
  },
  {
    id: 'sistem-basis-data-fathansyah',
    title: 'Basis Data',
    subtitle: 'Edisi Revisi',
    author: 'Fathansyah',
    publisher: 'Informatika Bandung',
    year: 2015,
    category: 'ilmu-komputer',
    condition: 'seperti-baru',
    price: 58000,
    originalPrice: 99000,
    listingType: 'tukar',
    exchangeWish: 'Algoritma dan Pemrograman (Rinaldi Munir)',
    city: 'Malang',
    campus: 'Universitas Brawijaya',
    sellerId: 'demo-kadek',
    description:
      'Konsep ERD, normalisasi, hingga SQL dasar. Buku titipan kakak saya yang sudah lulus, mau ditukar dengan buku algoritma.',
    conditionNotes: 'Sangat bersih, sampul mengkilap.',
    postedAt: '2026-12-16',
    views: 41,
    saves: 3,
    cover: { bg: '#312e81', fg: '#eef2ff', accent: '#34d399', motif: 'grid' },
    isDemo: true,
  },
]

export interface ExchangeRequest {
  id: string
  direction: 'masuk' | 'keluar'
  /** Buku milik pengguna yang diminta / ditawarkan. */
  myBookId: string
  /** Buku pihak lain. */
  theirBookId: string
  counterpartId: string
  note: string
  createdAt: string
  status: 'menunggu' | 'diterima' | 'ditolak' | 'dibatalkan' | 'selesai'
}

export const exchangeRequests: ExchangeRequest[] = [
  {
    id: 'tx-req-01',
    direction: 'masuk',
    myBookId: 'dasar-dasar-ilmu-politik-budiardjo',
    theirBookId: 'metode-penelitian-sugiyono',
    counterpartId: 'demo-sekar',
    note: 'Halo Alya, aku butuh buku Budiardjo untuk semester depan. Bukuku masih bagus, bisa COD di Stasiun UI?',
    createdAt: '2026-12-15',
    status: 'menunggu',
  },
  {
    id: 'tx-req-02',
    direction: 'masuk',
    myBookId: 'kalkulus-purcell-jilid-1',
    theirBookId: 'fisika-dasar-halliday',
    counterpartId: 'demo-bagas',
    note: 'Mau tukar Fisika Dasar Jilid 1 dengan Kalkulus? Ongkir aku yang tanggung.',
    createdAt: '2026-12-14',
    status: 'menunggu',
  },
  {
    id: 'tx-req-03',
    direction: 'keluar',
    myBookId: 'akuntansi-keuangan-menengah-kieso',
    theirBookId: 'manajemen-pemasaran-kotler',
    counterpartId: 'demo-putri',
    note: 'Kak Putri, AKM-ku masih lengkap dengan catatan PSAK. Tertarik tukar?',
    createdAt: '2026-12-09',
    status: 'diterima',
  },
]

export type TransactionStatus =
  | 'menunggu-pembayaran'
  | 'diproses'
  | 'selesai'
  | 'dibatalkan'

export interface Transaction {
  id: string
  role: 'pembeli' | 'penjual'
  bookId: string
  counterpartId: string
  amount: number
  /** Biaya layanan platform (disiapkan untuk monetisasi, saat ini Rp0). */
  serviceFee: number
  method: 'cod' | 'transfer' | 'qris'
  status: TransactionStatus
  date: string
}

export const transactions: Transaction[] = [
  {
    id: 'BB-2612-0471',
    role: 'pembeli',
    bookId: 'statistika-untuk-penelitian-sugiyono',
    counterpartId: 'demo-rizky',
    amount: 54000,
    serviceFee: 0,
    method: 'cod',
    status: 'diproses',
    date: '2026-12-12',
  },
  {
    id: 'BB-2611-0318',
    role: 'penjual',
    bookId: 'kalkulus-purcell-jilid-1',
    counterpartId: 'demo-kadek',
    amount: 82000,
    serviceFee: 0,
    method: 'transfer',
    status: 'selesai',
    date: '2026-11-21',
  },
  {
    id: 'BB-2611-0207',
    role: 'pembeli',
    bookId: 'farmakologi-terapi-fkui',
    counterpartId: 'demo-nadia',
    amount: 148000,
    serviceFee: 0,
    method: 'qris',
    status: 'menunggu-pembayaran',
    date: '2026-11-14',
  },
  {
    id: 'BB-2610-0119',
    role: 'pembeli',
    bookId: 'pokok-pokok-hukum-perdata-subekti',
    counterpartId: 'demo-sekar',
    amount: 40000,
    serviceFee: 0,
    method: 'cod',
    status: 'dibatalkan',
    date: '2026-10-30',
  },
]

export const faqs = [
  {
    q: 'Apakah BukuBalik gratis digunakan?',
    a: 'Ya. Mendaftar, memasang iklan buku, dan mengajukan tukar buku sepenuhnya gratis. Ke depan kami menyiapkan fitur penjual premium dan biaya layanan kecil untuk transaksi yang dibayar lewat platform, dan akan diumumkan jauh hari sebelumnya.',
  },
  {
    q: 'Bagaimana cara kerja tukar buku?',
    a: 'Buka halaman buku yang kamu incar, klik "Ajukan Tukar", lalu pilih salah satu buku milikmu untuk ditawarkan. Pemilik buku bisa menerima atau menolak permintaan dari dasbornya. Setelah diterima, kalian menentukan tempat COD atau pengiriman lewat pesan.',
  },
  {
    q: 'Bagaimana pembayaran dilakukan?',
    a: 'Untuk saat ini pembayaran dilakukan langsung antara pembeli dan penjual, misalnya saat COD di kampus atau lewat transfer. Pembayaran QRIS di dalam platform sedang kami siapkan dan belum aktif.',
  },
  {
    q: 'Apa bedanya listing demo dengan listing asli?',
    a: 'Listing demo diberi label "Demo" dan hanya berfungsi sebagai contoh tampilan. Tombol WhatsApp dinonaktifkan pada listing demo agar tidak ada pesan yang terkirim ke nomor sungguhan.',
  },
  {
    q: 'Bagaimana jika saya menemukan listing yang mencurigakan?',
    a: 'Gunakan tombol "Laporkan" di halaman buku. Tim moderasi akan meninjau laporan dan dapat menurunkan listing atau menonaktifkan akun yang melanggar aturan komunitas.',
  },
  {
    q: 'Kampus mana saja yang didukung?',
    a: 'Semua perguruan tinggi di Indonesia. Kamu bisa memfilter buku berdasarkan kota agar lebih mudah bertemu langsung dengan penjual di sekitar kampusmu.',
  },
]

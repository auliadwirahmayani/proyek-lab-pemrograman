import {
  books as demoBooks,
  categories,
  sellers,
  type Book,
  type CategoryId,
  type Condition,
  type ListingType,
} from '@/data/fixtures'

/**
 * Lapisan akses data katalog. Pada milestone 1 fungsi-fungsi ini membaca data
 * demo dari `src/data/fixtures.ts`. Milestone berikutnya mengganti isinya
 * dengan kueri ke database tanpa mengubah komponen yang memanggilnya.
 */

export type SortOption = 'terbaru' | 'termurah' | 'termahal' | 'populer'

export const sortLabels: Record<SortOption, string> = {
  terbaru: 'Terbaru',
  termurah: 'Harga terendah',
  termahal: 'Harga tertinggi',
  populer: 'Paling diminati',
}

export interface CatalogFilters {
  q?: string
  kategori?: CategoryId
  kondisi?: Condition
  tipe?: ListingType | 'tukar-saja'
  kota?: string
  maks?: number
  urut?: SortOption
}

export function getCategory(id: CategoryId) {
  return categories.find((c) => c.id === id)
}

export function getSeller(id: string) {
  return sellers.find((s) => s.id === id)
}

export function getDemoBook(id: string) {
  return demoBooks.find((b) => b.id === id)
}

export function cities(all: Book[]) {
  return Array.from(new Set(all.map((b) => b.city))).sort((a, b) =>
    a.localeCompare(b, 'id'),
  )
}

export function countByCategory(all: Book[]) {
  const counts = new Map<CategoryId, number>()
  for (const b of all) counts.set(b.category, (counts.get(b.category) ?? 0) + 1)
  return counts
}

export function filterBooks(all: Book[], f: CatalogFilters) {
  const q = f.q?.trim().toLowerCase()
  const result = all.filter((b) => {
    if (q) {
      const haystack =
        `${b.title} ${b.subtitle ?? ''} ${b.author} ${b.publisher} ${b.campus} ${b.city}`.toLowerCase()
      if (!q.split(/\s+/).every((word) => haystack.includes(word))) return false
    }
    if (f.kategori && b.category !== f.kategori) return false
    if (f.kondisi && b.condition !== f.kondisi) return false
    if (f.kota && b.city !== f.kota) return false
    if (f.maks && b.listingType !== 'tukar' && b.price > f.maks) return false
    if (f.tipe === 'jual' && b.listingType === 'tukar') return false
    if (f.tipe === 'tukar' && b.listingType === 'jual') return false
    if (f.tipe === 'tukar-saja' && b.listingType !== 'tukar') return false
    return true
  })

  const sort = f.urut ?? 'terbaru'
  return result.sort((a, b) => {
    if (sort === 'termurah') return a.price - b.price
    if (sort === 'termahal') return b.price - a.price
    if (sort === 'populer') return b.saves - a.saves
    return b.postedAt.localeCompare(a.postedAt)
  })
}

export function relatedBooks(all: Book[], book: Book, limit = 4) {
  return all
    .filter((b) => b.id !== book.id && b.category === book.category)
    .concat(all.filter((b) => b.id !== book.id && b.category !== book.category))
    .slice(0, limit)
}

export const featuredBookIds = [
  'anatomi-klinis-snell',
  'algoritma-pemrograman-munir',
  'statistika-untuk-penelitian-sugiyono',
  'pengantar-ekonomi-makro-mankiw',
  'fisika-dasar-halliday',
  'psikologi-perkembangan-hurlock',
  'farmakologi-terapi-fkui',
  'dasar-dasar-ilmu-politik-budiardjo',
]

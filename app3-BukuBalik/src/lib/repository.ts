import type { Book, ExchangeRequest } from '@/data/fixtures'
import { dbRequest, getSession, publicDbRequest } from './supabase'

export interface BookRow {
  id: string; seller_id: string; title: string; subtitle: string | null; author: string; publisher: string
  edition: string | null; year: number; isbn: string | null; category: Book['category']; condition: Book['condition']
  listing_type: Book['listingType']; price: number; original_price: number | null; exchange_wish: string | null
  city: string; campus: string; description: string; condition_notes: string | null; image_url: string | null
  cover: Book['cover'] | null; whatsapp: string | null; status: 'aktif' | 'terjual'; views: number; created_at: string
}
const defaultCover: Book['cover'] = { bg: '#172554', fg: '#ffffff', accent: '#60a5fa', motif: 'wave' }
export function fromBookRow(row: BookRow): Book {
  return {
    id: row.id, sellerId: row.seller_id, title: row.title, subtitle: row.subtitle ?? undefined,
    author: row.author, publisher: row.publisher, edition: row.edition ?? undefined, year: row.year,
    isbn: row.isbn ?? undefined, category: row.category, condition: row.condition, price: row.price,
    originalPrice: row.original_price ?? undefined, listingType: row.listing_type,
    exchangeWish: row.exchange_wish ?? undefined, city: row.city, campus: row.campus,
    description: row.description, conditionNotes: row.condition_notes ?? '', imageUrl: row.image_url ?? undefined,
    cover: row.cover ?? defaultCover, whatsapp: row.whatsapp ?? undefined, status: row.status,
    views: row.views, saves: 0, postedAt: row.created_at.slice(0, 10), isDemo: false,
  }
}
export function toBookRow(book: Partial<Book>, sellerId: string) {
  return {
    seller_id: sellerId, title: book.title, subtitle: book.subtitle ?? null, author: book.author,
    publisher: book.publisher, edition: book.edition ?? null, year: book.year, isbn: book.isbn ?? null,
    category: book.category, condition: book.condition, listing_type: book.listingType, price: book.price ?? 0,
    original_price: book.originalPrice ?? null, exchange_wish: book.exchangeWish ?? null,
    city: book.city, campus: book.campus, description: book.description, condition_notes: book.conditionNotes ?? null,
    image_url: book.imageUrl ?? null, cover: book.cover ?? defaultCover, whatsapp: book.whatsapp ?? null, status: book.status ?? 'aktif',
  }
}
export async function listPublicBooks() {
  const rows = await publicDbRequest<BookRow[]>('book_listings', 'select=*&order=created_at.desc')
  return rows.map(fromBookRow)
}
export async function createBook(book: Partial<Book>, userId: string) {
  const rows = await dbRequest<BookRow[]>('book_listings', { method: 'POST', query: 'select=*', body: toBookRow(book, userId), prefer: 'return=representation' })
  return fromBookRow(rows[0])
}
export async function updateBook(id: string, book: Partial<Book>) {
  const patch: Record<string, unknown> = toBookRow(book, '')
  delete patch.seller_id
  const fields: Record<string, keyof Book> = {
    title: 'title', subtitle: 'subtitle', author: 'author', publisher: 'publisher', edition: 'edition',
    year: 'year', isbn: 'isbn', category: 'category', condition: 'condition', listing_type: 'listingType',
    price: 'price', original_price: 'originalPrice', exchange_wish: 'exchangeWish', city: 'city', campus: 'campus',
    description: 'description', condition_notes: 'conditionNotes', image_url: 'imageUrl', cover: 'cover',
    whatsapp: 'whatsapp', status: 'status',
  }
  for (const [column, key] of Object.entries(fields)) if (book[key] === undefined) delete patch[column]
  const rows = await dbRequest<BookRow[]>('book_listings', { method: 'PATCH', query: `id=eq.${encodeURIComponent(id)}&select=*`, body: patch, prefer: 'return=representation' })
  if (!rows[0]) throw new Error('Listing tidak ditemukan atau kamu tidak memiliki akses.')
  return fromBookRow(rows[0])
}
export async function deleteBook(id: string) {
  await dbRequest<null>('book_listings', { method: 'DELETE', query: `id=eq.${encodeURIComponent(id)}` })
}
export async function listWishlist(userId: string) {
  const rows = await dbRequest<{ book_id: string }[]>('wishlists', { query: `user_id=eq.${encodeURIComponent(userId)}&select=book_id` })
  return rows.map((row) => row.book_id)
}
export async function addWishlist(bookId: string, userId: string) {
  await dbRequest<null>('wishlists', { method: 'POST', body: { book_id: bookId, user_id: userId }, prefer: 'resolution=merge-duplicates,return=minimal' })
}
export async function removeWishlist(bookId: string, userId: string) {
  await dbRequest<null>('wishlists', { method: 'DELETE', query: `book_id=eq.${encodeURIComponent(bookId)}&user_id=eq.${encodeURIComponent(userId)}` })
}
export async function listExchangeRequests(userId: string): Promise<ExchangeRequest[]> {
  const rows = await dbRequest<{ id: string; requester_id: string; owner_id: string; offered_book_id: string; requested_book_id: string; note: string; status: ExchangeRequest['status']; created_at: string }[]>('exchange_requests', { query: `select=*&or=(requester_id.eq.${encodeURIComponent(userId)},owner_id.eq.${encodeURIComponent(userId)})&order=created_at.desc` })
  return rows.map((row) => ({ id: row.id, direction: row.owner_id === userId ? 'masuk' : 'keluar', myBookId: row.owner_id === userId ? row.requested_book_id : row.offered_book_id, theirBookId: row.owner_id === userId ? row.offered_book_id : row.requested_book_id, counterpartId: row.owner_id === userId ? row.requester_id : row.owner_id, note: row.note, createdAt: row.created_at.slice(0, 10), status: row.status }))
}
export async function createExchangeRequest(input: { offeredBookId: string; requestedBookId: string; ownerId: string; note: string }) {
  const requesterId = getSession()?.user.id
  if (!requesterId) throw new Error('Silakan masuk untuk mengajukan pertukaran buku.')
  return dbRequest('exchange_requests', { method: 'POST', body: { requester_id: requesterId, owner_id: input.ownerId, offered_book_id: input.offeredBookId, requested_book_id: input.requestedBookId, note: input.note }, prefer: 'return=representation' })
}
export async function updateExchangeStatus(id: string, status: ExchangeRequest['status'] | 'selesai') {
  await dbRequest('exchange_requests', { method: 'PATCH', query: `id=eq.${encodeURIComponent(id)}`, body: { status, updated_at: new Date().toISOString() } })
}

export interface ProfileRow { id: string; full_name: string; campus: string; major: string; city: string; whatsapp: string | null; bio: string | null; role: 'user' | 'admin' }
export async function getProfile(userId: string) {
  const rows = await dbRequest<ProfileRow[]>('profiles', { query: `id=eq.${encodeURIComponent(userId)}&select=*` })
  return rows[0] ?? null
}
export async function saveProfile(userId: string, profile: { name: string; campus: string; major: string; city: string; whatsapp: string; bio: string }) {
  const rows = await dbRequest<ProfileRow[]>('profiles', { method: 'PATCH', query: `id=eq.${encodeURIComponent(userId)}&select=*`, body: { full_name: profile.name, campus: profile.campus, major: profile.major, city: profile.city, whatsapp: profile.whatsapp || null, bio: profile.bio }, prefer: 'return=representation' })
  if (!rows[0]) throw new Error('Profil tidak ditemukan atau tidak dapat diperbarui.')
  return rows[0]
}

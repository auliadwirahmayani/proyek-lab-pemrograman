import { createFileRoute, Link } from '@tanstack/react-router'
import {
  BadgeCheck,
  BookX,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  Info,
  MapPin,
  Pencil,
  Repeat2,
  Star,
} from 'lucide-react'
import { ExchangeDialog, MessageDialog, ReportDialog } from '@/components/book-actions'
import { BookCard } from '@/components/book-card'
import { BookCover } from '@/components/book-cover'
import { DemoBadge } from '@/components/demo-badge'
import { WishlistButton } from '@/components/wishlist-button'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { CURRENT_USER_ID, conditions, listingTypes, type Book } from '@/data/fixtures'
import { getCategory, getDemoBook, getSeller, relatedBooks } from '@/lib/catalog'
import { useAllBooks, useHydrated, useRemoteBooksReady } from '@/lib/demo-store'
import { discountPercent, formatDate, formatRelative, formatRupiah, initials } from '@/lib/format'
import { useAuth } from '@/lib/auth'

export const Route = createFileRoute('/buku/$bookId')({
  loader: ({ params }) => ({ title: getDemoBook(params.bookId)?.title ?? null }),
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.title
          ? `${loaderData.title} — BukuBalik`
          : 'Detail buku — BukuBalik',
      },
    ],
  }),
  component: BookDetailPage,
})

function BookDetailPage() {
  const { bookId } = Route.useParams()
  const all = useAllBooks()
  const hydrated = useHydrated()
  const remoteReady = useRemoteBooksReady()
  const book = all.find((b) => b.id === bookId)

  if (!book) {
    return hydrated && remoteReady ? <MissingBook /> : <DetailSkeleton />
  }
  return <BookDetail book={book} all={all} />
}

function BookDetail({ book, all }: { book: Book; all: Book[] }) {
  const { user } = useAuth()
  const seller = getSeller(book.sellerId)
  const category = getCategory(book.category)
  const off = discountPercent(book.price, book.originalPrice)
  const isMine = book.sellerId === (user?.id ?? CURRENT_USER_ID) && (user ? !book.isDemo : book.isDemo)
  const related = relatedBooks(all, book)
  const waText = encodeURIComponent(
    `Halo, saya tertarik dengan buku "${book.title}" di BukuBalik. Apakah masih tersedia?`,
  )

  return (
    <main className="mx-auto max-w-content px-4 py-8 sm:px-6 md:py-12">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link to="/katalog" className="hover:text-foreground">Katalog</Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        {category && (
          <>
            <Link to="/katalog" search={{ kategori: category.id }} className="hover:text-foreground">
              {category.name}
            </Link>
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </>
        )}
        <span className="line-clamp-1 text-foreground">{book.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="bg-grid relative grid place-items-center overflow-hidden rounded-2xl border border-border bg-muted px-6 py-12 sm:py-16">
            <BookCover
              book={book}
              priority
              className="w-[58%] max-w-[300px] shadow-[0_40px_60px_-24px_rgb(15_23_42/0.55)]"
            />
            <div className="absolute top-4 left-4 flex gap-2">
              {book.isDemo && <DemoBadge />}
            </div>
            <WishlistButton bookId={book.id} title={book.title} isDemo={book.isDemo} className="absolute top-3 right-3" />
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5"><Eye className="size-4" aria-hidden="true" /> {book.views} dilihat</span>
              <span className="inline-flex items-center gap-1.5"><Heart className="size-4" aria-hidden="true" /> {book.saves} disimpan</span>
            </span>
            <ReportDialog book={book} />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
              {category?.name}
            </span>
            <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
              {listingTypes[book.listingType]}
            </span>
            {book.status === 'terjual' && (
              <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-semibold text-destructive">Terjual</span>
            )}
          </div>
          <h1 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight text-primary sm:text-4xl">
            {book.title}
          </h1>
          {book.subtitle && <p className="mt-1.5 text-lg text-muted-foreground">{book.subtitle}</p>}
          <p className="mt-3 text-[15px] text-foreground">
            oleh <span className="font-semibold">{book.author}</span>
          </p>

          <div className="mt-7 rounded-2xl border border-border bg-card p-6 shadow-soft">
            {book.listingType === 'tukar' ? (
              <div>
                <p className="text-sm text-muted-foreground">Listing khusus tukar</p>
                <p className="mt-1 text-3xl font-extrabold text-primary">Tukar buku</p>
              </div>
            ) : (
              <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
                <p className="text-3xl font-extrabold tracking-tight text-primary">
                  {formatRupiah(book.price)}
                </p>
                {book.originalPrice && (
                  <p className="pb-1 text-sm text-muted-foreground">
                    Harga baru <span className="line-through">{formatRupiah(book.originalPrice)}</span>
                  </p>
                )}
                {off && (
                  <span className="mb-1 rounded-md bg-success-soft px-2 py-0.5 text-xs font-bold text-success">
                    Hemat {off}%
                  </span>
                )}
              </div>
            )}
            {book.exchangeWish && (
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm">
                <Repeat2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                <span>
                  <span className="font-semibold">Mau ditukar dengan:</span> {book.exchangeWish}
                </span>
              </p>
            )}

            {isMine ? (
              <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                <Button size="lg" asChild className="h-11 bg-brand hover:bg-brand/90">
                  <Link to="/jual" search={{ edit: book.id }}>
                    <Pencil />
                    Edit listing
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="h-11">
                  <Link to="/dasbor" search={{ tab: 'listing' }}>Kelola di dasbor</Link>
                </Button>
                <p className="text-sm text-muted-foreground sm:col-span-2">Ini listing milikmu.</p>
              </div>
            ) : (
              <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <MessageDialog book={book} seller={seller} />
                </div>
                {book.whatsapp && !book.isDemo ? (
                  <Button size="lg" variant="outline" asChild className="h-11">
                    <a href={`https://wa.me/${book.whatsapp}?text=${waText}`} target="_blank" rel="noopener noreferrer">
                      <WhatsAppIcon />
                      WhatsApp
                    </a>
                  </Button>
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span tabIndex={0} className="block rounded-md">
                        <Button size="lg" variant="outline" disabled className="h-11 w-full">
                          <WhatsAppIcon />
                          WhatsApp
                        </Button>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>Nomor WhatsApp tidak tersedia untuk listing demo.</TooltipContent>
                  </Tooltip>
                )}
                {book.listingType !== 'jual' ? (
                  <ExchangeDialog book={book} />
                ) : (
                  <WishlistButton bookId={book.id} title={book.title} isDemo={book.isDemo} variant="full" />
                )}
              </div>
            )}
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              Pembayaran dilakukan langsung ke penjual (COD atau transfer). Pembayaran QRIS
              lewat BukuBalik sedang disiapkan dan belum aktif.
            </p>
          </div>

          <dl className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border text-sm sm:grid-cols-3">
            <Spec label="Kondisi" value={conditions[book.condition].label} />
            <Spec label="Penerbit" value={book.publisher} />
            <Spec label="Edisi" value={book.edition ?? '—'} />
            <Spec label="Tahun terbit" value={String(book.year)} />
            <Spec label="ISBN" value={book.isbn ?? '—'} />
            <Spec label="Diunggah" value={formatRelative(book.postedAt)} />
          </dl>

          <section className="mt-9">
            <h2 className="text-lg font-bold text-foreground">Deskripsi</h2>
            <p className="mt-2 leading-relaxed whitespace-pre-line text-muted-foreground">{book.description}</p>
            <h3 className="mt-6 text-sm font-bold text-foreground">
              Catatan kondisi · {conditions[book.condition].label}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {book.conditionNotes || conditions[book.condition].description}
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-foreground">
              <MapPin className="size-4 text-brand" aria-hidden="true" />
              {book.city} · {book.campus}
            </p>
          </section>

          {seller && (
            <section aria-label="Penjual" className="mt-9 rounded-2xl border border-border p-5">
              <div className="flex items-center gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {initials(seller.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-bold text-foreground">
                    {seller.name}
                    <BadgeCheck className="size-4 text-brand" aria-label="Mahasiswa terverifikasi" />
                    {seller.isDemo && <DemoBadge />}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {seller.major} · {seller.campus}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4 text-sm">
                <p>
                  <span className="flex items-center gap-1 font-bold text-foreground">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                    {seller.rating.toFixed(1)}
                  </span>
                  <span className="text-xs text-muted-foreground">{seller.reviews} ulasan</span>
                </p>
                <p>
                  <span className="flex items-center gap-1 font-bold text-foreground">
                    <Clock className="size-3.5" aria-hidden="true" />
                    {seller.responseTime}
                  </span>
                  <span className="text-xs text-muted-foreground">waktu balas</span>
                </p>
                <p>
                  <span className="block font-bold text-foreground">{formatDate(seller.joined).replace(/^\d+ /, '')}</span>
                  <span className="text-xs text-muted-foreground">bergabung</span>
                </p>
              </div>
            </section>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="text-2xl font-extrabold tracking-tight text-primary">Buku serupa</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {related.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate font-semibold text-foreground">{value}</dd>
    </div>
  )
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-current text-[#1f9d55]">
      <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3ZM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8Zm0-21.6A11.8 11.8 0 0 0 1.8 17.9L.2 23.8l6-1.6A11.8 11.8 0 1 0 12 .2Z" />
    </svg>
  )
}

function MissingBook() {
  return (
    <main className="mx-auto grid min-h-[60svh] max-w-md place-items-center px-6 py-16 text-center">
      <div>
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-primary">
          <BookX className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold text-primary">Buku tidak ditemukan</h1>
        <p className="mt-2 text-muted-foreground">
          Listing ini mungkin sudah dihapus atau terjual. Cari buku lain di katalog.
        </p>
        <Button asChild className="mt-6 bg-brand hover:bg-brand/90">
          <Link to="/katalog">Kembali ke katalog</Link>
        </Button>
      </div>
    </main>
  )
}

function DetailSkeleton() {
  return (
    <main className="mx-auto grid max-w-content gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
      <Skeleton className="aspect-[4/4.2] rounded-2xl" />
      <div className="space-y-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-10 w-4/5" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    </main>
  )
}

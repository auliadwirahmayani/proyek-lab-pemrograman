import { Link } from '@tanstack/react-router'
import { MapPin, Repeat2 } from 'lucide-react'
import { conditions, type Book } from '@/data/fixtures'
import { discountPercent, formatRupiah } from '@/lib/format'
import { cn } from '@/lib/utils'
import { BookCover } from './book-cover'
import { DemoBadge } from './demo-badge'
import { WishlistButton } from './wishlist-button'

export function BookCard({ book, className }: { book: Book; className?: string }) {
  const off = discountPercent(book.price, book.originalPrice)
  return (
    <Link
      to="/buku/$bookId"
      params={{ bookId: book.id }}
      className={cn(
        'group flex flex-col rounded-xl border border-border bg-card p-3 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:shadow-lift focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-lg bg-muted p-4 sm:p-5">
        <BookCover
          book={book}
          className="mx-auto w-[78%] shadow-[0_12px_24px_-10px_rgb(15_23_42/0.45)] transition-transform duration-500 group-hover:-rotate-1 group-hover:scale-[1.03] motion-reduce:transition-none"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {book.isDemo && <DemoBadge />}
          {book.listingType !== 'jual' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
              <Repeat2 className="size-3" aria-hidden="true" />
              {book.listingType === 'tukar' ? 'Tukar' : 'Bisa tukar'}
            </span>
          )}
        </div>
        <WishlistButton
          bookId={book.id}
          title={book.title}
          isDemo={book.isDemo}
          className="absolute top-2 right-2"
        />
      </div>
      <div className="flex flex-1 flex-col px-1 pt-3.5 pb-1">
        <p className="text-xs font-medium text-muted-foreground">
          {conditions[book.condition].label} · {book.year}
        </p>
        <h3 className="mt-1 line-clamp-2 text-[15px] leading-snug font-bold text-foreground">
          {book.title}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
          {book.author}
        </p>
        <div className="mt-auto pt-3">
          {book.listingType === 'tukar' ? (
            <p className="text-base font-extrabold text-primary">Khusus tukar</p>
          ) : (
            <p className="flex items-baseline gap-2">
              <span className="text-base font-extrabold text-primary">
                {formatRupiah(book.price)}
              </span>
              {off && (
                <span className="text-xs font-semibold text-success">-{off}%</span>
              )}
            </p>
          )}
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{book.city} · {book.campus}</span>
          </p>
        </div>
      </div>
    </Link>
  )
}

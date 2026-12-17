import type { Book, CoverStyle } from '@/data/fixtures'
import { cn } from '@/lib/utils'

function Motif({ cover }: { cover: CoverStyle }) {
  const stroke = cover.accent
  switch (cover.motif) {
    case 'grid':
      return (
        <g stroke={stroke} strokeWidth="1" opacity=".35">
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`v${i}`} x1={i * 40} y1="200" x2={i * 40} y2="400" />
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={200 + i * 40} x2="300" y2={200 + i * 40} />
          ))}
          <rect x="160" y="240" width="80" height="80" fill={stroke} opacity=".55" />
        </g>
      )
    case 'rings':
      return (
        <g fill="none" stroke={stroke} opacity=".5">
          {[40, 70, 100, 130, 160].map((r) => (
            <circle key={r} cx="260" cy="360" r={r} strokeWidth="1.5" />
          ))}
          <circle cx="260" cy="360" r="22" fill={stroke} opacity=".8" />
        </g>
      )
    case 'bars':
      return (
        <g fill={stroke}>
          <rect x="0" y="250" width="300" height="10" opacity=".7" />
          <rect x="0" y="270" width="300" height="4" opacity=".45" />
          <rect x="0" y="282" width="300" height="2" opacity=".3" />
          <rect x="0" y="372" width="300" height="28" opacity=".25" />
        </g>
      )
    case 'wave':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.6" opacity=".55">
          {[0, 14, 28, 42, 56, 70].map((o) => (
            <path
              key={o}
              d={`M-10 ${280 + o} C 60 ${240 + o}, 120 ${330 + o}, 190 ${280 + o} S 290 ${250 + o}, 320 ${285 + o}`}
            />
          ))}
        </g>
      )
    case 'dots':
      return (
        <g fill={stroke} opacity=".5">
          {Array.from({ length: 6 }, (_, r) =>
            Array.from({ length: 8 }, (_, c) => (
              <circle
                key={`${r}-${c}`}
                cx={22 + c * 37}
                cy={240 + r * 30}
                r={2 + ((r + c) % 3)}
              />
            )),
          )}
        </g>
      )
    case 'diagonal':
      return (
        <g stroke={stroke} strokeWidth="9" opacity=".35">
          {Array.from({ length: 10 }, (_, i) => (
            <line key={i} x1={-100 + i * 50} y1="400" x2={100 + i * 50} y2="200" />
          ))}
        </g>
      )
  }
}

/**
 * Sampul buku tipografis yang dibuat dari data listing. Jika penjual
 * mengunggah foto, foto itu yang ditampilkan.
 */
export function BookCover({
  book,
  className,
  priority = false,
}: {
  book: Pick<
    Book,
    'title' | 'subtitle' | 'author' | 'publisher' | 'edition' | 'cover' | 'imageUrl'
  >
  className?: string
  priority?: boolean
}) {
  if (book.imageUrl) {
    return (
      <div
        className={cn(
          'relative aspect-[3/4] overflow-hidden rounded-md bg-muted',
          className,
        )}
      >
        <img
          src={book.imageUrl}
          alt={`Foto buku ${book.title}`}
          loading={priority ? 'eager' : 'lazy'}
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    )
  }

  const { bg, fg, accent } = book.cover
  return (
    <div
      role="img"
      aria-label={`Sampul buku ${book.title} oleh ${book.author}`}
      className={cn(
        '@container relative aspect-[3/4] overflow-hidden rounded-md',
        className,
      )}
      style={{ backgroundColor: bg, color: fg }}
    >
      <svg
        viewBox="0 0 300 400"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
        aria-hidden="true"
      >
        <Motif cover={book.cover} />
      </svg>
      {/* punggung buku */}
      <div className="absolute inset-y-0 left-0 w-[5%] bg-gradient-to-r from-black/30 to-transparent" />
      <div className="absolute inset-y-0 left-[5%] w-px bg-white/15" />
      <div className="relative flex h-full flex-col p-[9cqw] pl-[12cqw]">
        <div
          className="mb-[4cqw] h-[1.2cqw] w-[16cqw] rounded-full"
          style={{ backgroundColor: accent }}
        />
        <p className="line-clamp-4 text-[9.5cqw] leading-[1.08] font-extrabold tracking-tight text-balance">
          {book.title}
        </p>
        {book.subtitle && (
          <p className="mt-[2.5cqw] line-clamp-2 text-[4.6cqw] leading-snug opacity-80">
            {book.subtitle}
          </p>
        )}
        <p className="mt-[4cqw] line-clamp-2 text-[4.6cqw] font-medium opacity-90">
          {book.author}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 text-[4cqw] font-semibold tracking-wide uppercase opacity-85">
          <span className="truncate">{book.publisher}</span>
          {book.edition && <span className="shrink-0">{book.edition}</span>}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/20" />
    </div>
  )
}

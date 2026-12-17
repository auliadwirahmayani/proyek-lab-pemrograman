import { Link } from '@tanstack/react-router'
import { categories } from '@/data/fixtures'
import { Logo } from './logo'

const linkClass = 'text-muted-foreground transition-colors hover:text-primary'

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-muted/60">
      <div className="mx-auto grid max-w-content gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Marketplace buku kuliah bekas untuk mahasiswa Indonesia. Jual, beli,
            dan tukar buku agar ilmunya terus berpindah tangan.
          </p>
          <p className="mt-4 text-sm font-semibold text-primary">
            Buku Lama, Kesempatan Baru.
          </p>
        </div>
        <FooterCol title="Jelajahi">
          <li><Link to="/katalog" className={linkClass}>Semua buku</Link></li>
          <li><Link to="/katalog" search={{ tipe: 'tukar' }} className={linkClass}>
            Tukar buku
          </Link></li>
          <li><Link to="/jual" className={linkClass}>Jual buku</Link></li>
          <li><Link to="/dasbor" className={linkClass}>Dasbor saya</Link></li>
        </FooterCol>
        <FooterCol title="Kategori populer">
          {categories.slice(0, 5).map((c) => (
            <li key={c.id}><Link to="/katalog" search={{ kategori: c.id }} className={linkClass}>
              {c.name}
            </Link></li>
          ))}
        </FooterCol>
        <FooterCol title="Bantuan">
          <li><Link to="/" hash="cara-kerja" className={linkClass}>
            Cara kerja
          </Link></li>
          <li><Link to="/" hash="faq" className={linkClass}>
            Pertanyaan umum
          </Link></li>
          <li><Link to="/masuk" className={linkClass}>Masuk / Daftar</Link></li>
        </FooterCol>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-content flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 BukuBalik. Dibuat untuk mahasiswa Indonesia.</p>
          <p>Listing berlabel “Demo” adalah contoh dan tidak benar-benar dijual.</p>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-sm font-bold text-foreground">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">{children}</ul>
    </div>
  )
}

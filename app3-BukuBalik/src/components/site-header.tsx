import { Link } from '@tanstack/react-router'
import { Heart, LayoutDashboard, Menu, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useDemoState } from '@/lib/demo-store'
import { useAuth } from '@/lib/auth'
import { signOut } from '@/lib/supabase'
import { toast } from 'sonner'
import { useEffect, useState } from 'react'
import { listWishlist } from '@/lib/repository'
import { Logo } from './logo'

function NavLinks({
  className,
  wrap = (node) => node,
}: {
  className: string
  wrap?: (node: React.ReactElement) => React.ReactNode
}) {
  return (
    <>
      {wrap(
        <Link to="/katalog" className={className} activeOptions={{ exact: true, includeSearch: true }}>
          Katalog
        </Link>,
      )}
      {wrap(
        <Link to="/katalog" search={{ tipe: 'tukar' }} className={className} activeOptions={{ includeSearch: true }}>
          Tukar Buku
        </Link>,
      )}
      {wrap(
        <Link to="/" hash="cara-kerja" className={className} activeOptions={{ exact: true, includeHash: true }}>
          Cara Kerja
        </Link>,
      )}
      {wrap(
        <Link to="/" hash="faq" className={className} activeOptions={{ exact: true, includeHash: true }}>
          FAQ
        </Link>,
      )}
    </>
  )
}

export function SiteHeader() {
  const { wishlist } = useDemoState()
  const { user } = useAuth()
  const [accountWishlistCount, setAccountWishlistCount] = useState(0)
  useEffect(() => {
    if (user) listWishlist(user.id).then((items) => setAccountWishlistCount(items.length)).catch(() => setAccountWishlistCount(0))
    else setAccountWishlistCount(0)
  }, [user?.id])
  const wishlistCount = user ? accountWishlistCount + wishlist.length : wishlist.length

  async function handleSignOut() {
    await signOut()
    toast.success('Kamu sudah keluar.')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-content items-center gap-6 px-4 sm:px-6">
        <Link to="/" aria-label="BukuBalik, beranda" className="rounded-md">
          <Logo />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          <NavLinks className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground" />
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
            <Link to="/katalog" aria-label="Cari buku">
              <Search />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" asChild className="relative">
            <Link
              to="/dasbor"
              search={{ tab: 'wishlist' }}
              aria-label={`Wishlist, ${wishlistCount} buku`}
            >
              <Heart />
              {wishlistCount > 0 && (
                <span className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] leading-4 font-bold text-brand-foreground">
                  {wishlistCount}
                </span>
              )}
            </Link>
          </Button>
          <Button variant="ghost" size="sm" asChild className="hidden lg:inline-flex">
            <Link to="/dasbor">
              <LayoutDashboard />
              Dasbor
            </Link>
          </Button>
          {user ? (
            <Button variant="outline" size="sm" onClick={handleSignOut} className="hidden sm:inline-flex">Keluar</Button>
          ) : (
            <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex"><Link to="/masuk">Masuk</Link></Button>
          )}
          <Button size="sm" asChild className="hidden bg-brand hover:bg-brand/90 sm:inline-flex">
            <Link to="/jual">
              <Plus />
              Jual Buku
            </Link>
          </Button>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Buka menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[86%] max-w-sm">
              <SheetHeader>
                <SheetTitle>
                  <Logo />
                </SheetTitle>
                <SheetDescription>Buku Lama, Kesempatan Baru.</SheetDescription>
              </SheetHeader>
              <nav aria-label="Navigasi seluler" className="flex flex-col gap-1 px-4">
                <NavLinks
                  className="rounded-lg px-3 py-3 text-base font-medium hover:bg-muted"
                  wrap={(node) => <SheetClose asChild>{node}</SheetClose>}
                />
                <SheetClose asChild>
                  <Link to="/dasbor" className="rounded-lg px-3 py-3 text-base font-medium hover:bg-muted">
                    Dasbor
                  </Link>
                </SheetClose>
              </nav>
              <div className="mt-auto grid gap-2 p-4">
                <SheetClose asChild>
                  <Button asChild size="lg" className="bg-brand hover:bg-brand/90">
                    <Link to="/jual">
                      <Plus />
                      Jual Buku
                    </Link>
                  </Button>
                </SheetClose>
                <SheetClose asChild>
                  {user ? <Button size="lg" variant="outline" onClick={handleSignOut}>Keluar</Button> : <Button asChild size="lg" variant="outline"><Link to="/masuk">Masuk / Daftar</Link></Button>}
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}

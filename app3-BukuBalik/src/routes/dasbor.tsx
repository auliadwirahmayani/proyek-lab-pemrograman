import { createFileRoute, Link } from '@tanstack/react-router'
import {
  BookCheck,
  Heart,
  LayoutGrid,
  Plus,
  Receipt,
  Repeat2,
  UserRound,
} from 'lucide-react'
import {
  ExchangePanel,
  ListingsPanel,
  OverviewPanel,
  ProfilePanel,
  TransactionsPanel,
  WishlistPanel,
} from '@/components/dashboard-panels'
import { DemoBadge } from '@/components/demo-badge'
import { Button } from '@/components/ui/button'
import { useDemoState, useExchangeRequests } from '@/lib/demo-store'
import { initials } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'

const tabs = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutGrid },
  { id: 'listing', label: 'Listing saya', icon: BookCheck },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'tukar', label: 'Tukar buku', icon: Repeat2 },
  { id: 'transaksi', label: 'Transaksi', icon: Receipt },
  { id: 'profil', label: 'Profil', icon: UserRound },
] as const

type TabId = (typeof tabs)[number]['id']

const titles: Record<TabId, { title: string; text: string }> = {
  ringkasan: { title: 'Ringkasan', text: 'Aktivitas jual, beli, dan tukar bukumu.' },
  listing: { title: 'Listing saya', text: 'Edit, tandai terjual, atau hapus buku yang kamu pasang.' },
  wishlist: { title: 'Wishlist', text: 'Buku yang kamu simpan untuk dibeli nanti.' },
  tukar: { title: 'Permintaan tukar', text: 'Terima atau tolak tawaran tukar dari mahasiswa lain.' },
  transaksi: { title: 'Riwayat transaksi', text: 'Catatan pembelian dan penjualanmu.' },
  profil: { title: 'Profil', text: 'Informasi yang dilihat pembeli di halaman listing.' },
}

export const Route = createFileRoute('/dasbor')({
  validateSearch: (input: Record<string, unknown>): { tab?: TabId } => ({
    tab: tabs.some((t) => t.id === input.tab) ? (input.tab as TabId) : undefined,
  }),
  head: () => ({ meta: [{ title: 'Dasbor — BukuBalik' }] }),
  component: DashboardPage,
})

function DashboardPage() {
  const { tab = 'ringkasan' } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { profile, wishlist } = useDemoState()
  const { user } = useAuth()
  const displayName = String(user?.user_metadata?.full_name ?? user?.email?.split('@')[0] ?? profile.name)
  const displayCampus = String(user?.user_metadata?.campus ?? profile.campus)
  const pending = useExchangeRequests().filter((r) => r.direction === 'masuk' && r.status === 'menunggu').length
  const go = (next: TabId) => void navigate({ search: { tab: next }, replace: true, resetScroll: false })

  return (
    <main className="mx-auto max-w-content px-4 py-10 sm:px-6 md:py-12">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
            {initials(displayName)}
          </span>
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold tracking-tight text-primary">
              Halo, {displayName.split(' ')[0]}
              {!user && <DemoBadge />}
            </h1>
            <p className="text-sm text-muted-foreground">
              {user ? displayCampus : `${profile.major} · ${profile.campus}`}
            </p>
          </div>
        </div>
        <Button asChild className="bg-brand hover:bg-brand/90">
          <Link to="/jual">
            <Plus />
            Jual buku
          </Link>
        </Button>
      </div>
      {user ? (
        <p className="mt-5 rounded-lg bg-success-soft px-4 py-3 text-sm text-foreground">Akun Supabase terhubung. Listing, wishlist, profil, dan permintaan tukar akun menggunakan database. Riwayat transaksi pembayaran belum aktif.</p>
      ) : (
        <p className="mt-5 rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">Kamu sedang melihat <span className="font-semibold text-foreground">akun demo</span>. Perubahan disimpan di perangkat ini. <Link to="/masuk" className="font-semibold text-brand hover:underline">Masuk atau daftar</Link> untuk akun sendiri.</p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="Menu dasbor" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
          <ul className="flex gap-1 lg:sticky lg:top-24 lg:flex-col">
            {tabs.map((t) => {
              const badge = t.id === 'wishlist' ? (user ? 0 : wishlist.length) : t.id === 'tukar' ? pending : 0
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => go(t.id)}
                    aria-current={tab === t.id ? 'page' : undefined}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors',
                      tab === t.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <t.icon className="size-4" aria-hidden="true" />
                    {t.label}
                    {badge > 0 && (
                      <span
                        className={cn(
                          'ml-auto grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] leading-5',
                          tab === t.id ? 'bg-white/20' : 'bg-brand-soft text-brand',
                        )}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <section aria-labelledby="dash-title" className="min-w-0">
          <h2 id="dash-title" className="text-xl font-bold text-foreground">{titles[tab].title}</h2>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">{titles[tab].text}</p>
          {tab === 'ringkasan' && <OverviewPanel onTab={go} />}
          {tab === 'listing' && <ListingsPanel />}
          {tab === 'wishlist' && <WishlistPanel />}
          {tab === 'tukar' && <ExchangePanel />}
          {tab === 'transaksi' && <TransactionsPanel />}
          {tab === 'profil' && <ProfilePanel />}
        </section>
      </div>
    </main>
  )
}

import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeftRight,
  BookCheck,
  Check,
  Crown,
  Eye,
  HandHeart,
  Heart,
  Pencil,
  Plus,
  Receipt,
  Repeat2,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { BookCard } from '@/components/book-card'
import { BookCover } from '@/components/book-cover'
import { DemoBadge } from '@/components/demo-badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import {
  CURRENT_USER_ID,
  conditions,
  transactions,
  type Book,
  type ExchangeRequest,
  type TransactionStatus,
} from '@/data/fixtures'
import { getSeller } from '@/lib/catalog'
import {
  demoActions,
  useAllBooks,
  useDemoState,
  useExchangeRequests,
  type DemoProfile,
} from '@/lib/demo-store'
import { formatDate, formatRelative, formatRupiah } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { deleteBook, getProfile, listWishlist, saveProfile, updateBook } from '@/lib/repository'

function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  text: string
  action?: React.ReactNode
}) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-border px-6 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-secondary text-primary">
        <Icon className="size-5" />
      </span>
      <h3 className="mt-4 font-bold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function OverviewPanel({ onTab }: { onTab: (tab: 'listing' | 'wishlist' | 'tukar' | 'transaksi') => void }) {
  const all = useAllBooks()
  const { wishlist } = useDemoState()
  const { user } = useAuth()
  const [accountWishlist, setAccountWishlist] = useState<string[]>([])
  useEffect(() => { if (user) listWishlist(user.id).then(setAccountWishlist).catch(() => setAccountWishlist([])); else setAccountWishlist([]) }, [user?.id])
  const requests = useExchangeRequests()
  const mine = all.filter((b) => b.sellerId === (user?.id ?? CURRENT_USER_ID) && (user ? !b.isDemo : b.isDemo))
  const pending = requests.filter((r) => r.direction === 'masuk' && r.status === 'menunggu')
  const sold = user ? [] : transactions.filter((t) => t.role === 'penjual' && t.status === 'selesai')
  const savedCount = user ? accountWishlist.length + wishlist.length : wishlist.length

  const stats = [
    { label: 'Listing aktif', value: mine.filter((b) => b.status !== 'terjual').length, icon: BookCheck, tab: 'listing' as const },
    { label: 'Wishlist', value: savedCount, icon: Heart, tab: 'wishlist' as const },
    { label: 'Tukar menunggu', value: pending.length, icon: Repeat2, tab: 'tukar' as const },
    { label: 'Buku terjual', value: sold.length, icon: Receipt, tab: 'transaksi' as const },
  ]

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => onTab(s.tab)}
            className="rounded-xl border border-border bg-card p-5 text-left shadow-soft transition-colors hover:border-brand/30"
          >
            <s.icon className="size-5 text-brand" aria-hidden="true" />
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-primary">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </button>
        ))}
      </div>

      {pending.length > 0 && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-brand/20 bg-brand-soft p-5 sm:flex-row sm:items-center">
          <p className="text-sm text-primary">
            <span className="font-bold">{pending.length} permintaan tukar</span> menunggu jawabanmu.
          </p>
          <Button size="sm" onClick={() => onTab('tukar')} className="bg-brand hover:bg-brand/90">
            Tinjau sekarang
          </Button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground">
          <Crown className="size-6 text-amber-300" aria-hidden="true" />
          <h3 className="mt-4 text-lg font-bold">BukuBalik Plus untuk penjual</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-blue-100/80">
            Listing disorot di halaman depan, statistik pengunjung, dan lencana penjual
            tepercaya. Sedang kami siapkan.
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-5"
            onClick={() => toast('Kamu masuk daftar tunggu BukuBalik Plus', { description: 'Kami kabari saat fitur ini dibuka.' })}
          >
            Gabung daftar tunggu
          </Button>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <HandHeart className="size-6 text-brand" aria-hidden="true" />
          <h3 className="mt-4 text-lg font-bold text-foreground">Dukung BukuBalik</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Donasi sukarela membantu kami tetap gratis untuk mahasiswa. Pembayaran donasi
            lewat QRIS belum aktif.
          </p>
          <Button size="sm" variant="outline" className="mt-5" disabled>
            Donasi via QRIS · segera hadir
          </Button>
        </div>
      </div>
    </div>
  )
}

export function ListingsPanel() {
  const all = useAllBooks()
  const { user } = useAuth()
  const mine = all.filter((b) => b.sellerId === (user?.id ?? CURRENT_USER_ID) && (user ? !b.isDemo : b.isDemo))

  if (mine.length === 0) {
    return (
      <EmptyState
        icon={BookCheck}
        title="Belum ada listing"
        text="Pasang buku pertamamu. Cukup foto, judul, dan harga."
        action={
          <Button asChild className="bg-brand hover:bg-brand/90">
            <Link to="/jual"><Plus />Jual buku</Link>
          </Button>
        }
      />
    )
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
      {mine.map((b) => (
        <li key={b.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <BookCover book={b} className={cn('w-14 shrink-0 rounded-sm', b.status === 'terjual' && 'opacity-50 grayscale')} />
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <Link to="/buku/$bookId" params={{ bookId: b.id }} className="truncate font-bold text-foreground hover:text-brand">
                  {b.title}
                </Link>
                {b.isDemo && <DemoBadge />}
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                    b.status === 'terjual' ? 'bg-secondary text-muted-foreground' : 'bg-success-soft text-success',
                  )}
                >
                  {b.status === 'terjual' ? 'Terjual' : 'Aktif'}
                </span>
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {b.listingType === 'tukar' ? 'Khusus tukar' : formatRupiah(b.price)} · {conditions[b.condition].label} · {formatRelative(b.postedAt)}
              </p>
              <p className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Eye className="size-3.5" aria-hidden="true" />{b.views}</span>
                <span className="inline-flex items-center gap-1"><Heart className="size-3.5" aria-hidden="true" />{b.saves}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const next = b.status === 'terjual' ? 'aktif' : 'terjual'
                const update = user && !b.isDemo ? updateBook(b.id, { status: next }) : Promise.resolve(demoActions.updateListing(b.id, { status: next }))
                void update.then(() => toast(next === 'terjual' ? 'Ditandai terjual' : 'Listing diaktifkan lagi', { description: b.title })).catch((error) => toast.error(error instanceof Error ? error.message : 'Status gagal diperbarui.'))
              }}
            >
              {b.status === 'terjual' ? 'Aktifkan lagi' : 'Tandai terjual'}
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/jual" search={{ edit: b.id }}><Pencil />Edit</Link>
            </Button>
            <DeleteListing book={b} isAuthenticated={Boolean(user && !b.isDemo)} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function DeleteListing({ book, isAuthenticated }: { book: Book; isAuthenticated: boolean }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label={`Hapus ${book.title}`}>
          <Trash2 />
          Hapus
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hapus listing ini?</DialogTitle>
          <DialogDescription>
            “{book.title}” akan dihapus dari katalog dan wishlist pembeli. Tindakan ini tidak bisa dibatalkan.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Batal</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button
              variant="destructive"
              onClick={() => {
                const action = isAuthenticated ? deleteBook(book.id) : Promise.resolve(demoActions.deleteListing(book.id))
                void action.then(() => toast('Listing dihapus', { description: book.title })).catch((error) => toast.error(error instanceof Error ? error.message : 'Listing gagal dihapus.'))
              }}
            >
              Hapus listing
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function WishlistPanel() {
  const all = useAllBooks()
  const { wishlist } = useDemoState()
  const { user } = useAuth()
  const [accountWishlist, setAccountWishlist] = useState<string[]>([])
  useEffect(() => { if (user) listWishlist(user.id).then(setAccountWishlist).catch((error) => toast.error(error.message)); else setAccountWishlist([]) }, [user?.id])
  const ids = user ? [...accountWishlist, ...wishlist] : wishlist
  const items = ids.map((id) => all.find((b) => b.id === id)).filter((b) => b !== undefined)

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Wishlist masih kosong"
        text="Tekan ikon hati di kartu buku untuk menyimpannya di sini."
        action={
          <Button asChild variant="outline">
            <Link to="/katalog">Jelajahi katalog</Link>
          </Button>
        }
      />
    )
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
      {items.map((b) => (
        <BookCard key={b.id} book={b} />
      ))}
    </div>
  )
}

const exchangeStatus: Record<ExchangeRequest['status'], { label: string; className: string }> = {
  menunggu: { label: 'Menunggu', className: 'bg-warning-soft text-warning' },
  diterima: { label: 'Diterima', className: 'bg-success-soft text-success' },
  ditolak: { label: 'Ditolak', className: 'bg-destructive/10 text-destructive' },
  dibatalkan: { label: 'Dibatalkan', className: 'bg-secondary text-muted-foreground' },
  selesai: { label: 'Selesai', className: 'bg-success-soft text-success' },
}

export function ExchangePanel() {
  const all = useAllBooks()
  const requests = useExchangeRequests()
  const { user } = useAuth()
  const [view, setView] = useState<'masuk' | 'keluar'>('masuk')
  async function changeStatus(id: string, status: ExchangeRequest['status']) {
    try {
      if (user && !id.startsWith('tx-req')) await updateExchangeStatus(id, status)
      else demoActions.setExchangeStatus(id, status)
      toast.success(`Status permintaan diperbarui: ${exchangeStatus[status].label}`)
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Status gagal diperbarui.') }
  }
  const list = requests.filter((r) => r.direction === view)

  return (
    <div>
      <div role="tablist" aria-label="Arah permintaan" className="inline-flex rounded-lg bg-muted p-1">
        {(['masuk', 'keluar'] as const).map((v) => (
          <button
            key={v}
            role="tab"
            type="button"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cn(
              'rounded-md px-4 py-1.5 text-sm font-semibold transition-colors',
              view === v ? 'bg-background text-primary shadow-soft' : 'text-muted-foreground',
            )}
          >
            {v === 'masuk' ? 'Masuk' : 'Terkirim'} ({requests.filter((r) => r.direction === v).length})
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-4">
        {list.length === 0 && (
          <EmptyState
            icon={ArrowLeftRight}
            title={view === 'masuk' ? 'Belum ada permintaan masuk' : 'Belum ada permintaan terkirim'}
            text="Ajukan tukar dari halaman buku berlabel “Bisa tukar”."
            action={
              <Button asChild variant="outline">
                <Link to="/katalog" search={{ tipe: 'tukar' }}>Cari buku untuk ditukar</Link>
              </Button>
            }
          />
        )}
        {list.map((r) => {
          const myBook = all.find((b) => b.id === r.myBookId)
          const theirBook = all.find((b) => b.id === r.theirBookId)
          const person = getSeller(r.counterpartId)
          const st = exchangeStatus[r.status]
          return (
            <article key={r.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm">
                  <span className="font-bold text-foreground">{person?.name ?? 'Pengguna'}</span>
                  <span className="text-muted-foreground"> · {person?.campus} · {formatRelative(r.createdAt)}</span>
                </p>
                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', st.className)}>{st.label}</span>
              </div>
              <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <SwapBook book={view === 'masuk' ? theirBook : myBook} label={view === 'masuk' ? 'Ditawarkan' : 'Kamu tawarkan'} />
                <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand">
                  <ArrowLeftRight className="size-4" aria-label="ditukar dengan" />
                </span>
                <SwapBook book={view === 'masuk' ? myBook : theirBook} label={view === 'masuk' ? 'Bukumu' : 'Buku incaran'} />
              </div>
              <p className="mt-4 rounded-lg bg-muted px-3.5 py-2.5 text-sm leading-relaxed text-foreground">“{r.note}”</p>
              {r.status === 'menunggu' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {view === 'masuk' ? (
                    <>
                      <Button
                        size="sm"
                        className="bg-brand hover:bg-brand/90"
                        onClick={() => {
                          void changeStatus(r.id, 'diterima')
                        }}
                      >
                        <Check />
                        Terima
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void changeStatus(r.id, 'ditolak')
                        }}
                      >
                        <X />
                        Tolak
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        void changeStatus(r.id, 'dibatalkan')
                      }}
                    >
                      Batalkan permintaan
                    </Button>
                  )}
                </div>
              )}
              {r.status === 'diterima' && (
                <div className="mt-4">
                  <Button size="sm" onClick={() => void changeStatus(r.id, 'selesai')} className="bg-brand hover:bg-brand/90">Tandai selesai</Button>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

function SwapBook({ book, label }: { book?: Book; label: string }) {
  if (!book) {
    return <p className="text-sm text-muted-foreground">Listing tidak tersedia</p>
  }
  return (
    <Link to="/buku/$bookId" params={{ bookId: book.id }} className="flex min-w-0 items-center gap-3 rounded-lg p-1 hover:bg-muted">
      <BookCover book={book} className="w-11 shrink-0 rounded-sm" />
      <span className="min-w-0">
        <span className="block text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{label}</span>
        <span className="line-clamp-2 text-sm font-semibold text-foreground">{book.title}</span>
      </span>
    </Link>
  )
}

const txStatus: Record<TransactionStatus, { label: string; className: string }> = {
  'menunggu-pembayaran': { label: 'Menunggu pembayaran', className: 'bg-warning-soft text-warning' },
  diproses: { label: 'Diproses', className: 'bg-brand-soft text-brand' },
  selesai: { label: 'Selesai', className: 'bg-success-soft text-success' },
  dibatalkan: { label: 'Dibatalkan', className: 'bg-secondary text-muted-foreground' },
}

const methods = { cod: 'COD', transfer: 'Transfer bank', qris: 'QRIS (segera hadir)' }

export function TransactionsPanel() {
  const all = useAllBooks()
  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-lg border border-warning/20 bg-warning-soft/70 px-3.5 py-2.5 text-xs leading-relaxed text-warning">
        Riwayat ini adalah data demo. BukuBalik belum memproses pembayaran; transaksi dicatat
        sebagai kesepakatan antara pembeli dan penjual.
      </p>
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">No. transaksi</TableHead>
              <TableHead>Buku</TableHead>
              <TableHead>Peran</TableHead>
              <TableHead>Metode</TableHead>
              <TableHead className="text-right">Nominal</TableHead>
              <TableHead className="text-right">Biaya layanan</TableHead>
              <TableHead className="pr-5">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((t) => {
              const book = all.find((b) => b.id === t.bookId)
              const st = txStatus[t.status]
              return (
                <TableRow key={t.id}>
                  <TableCell className="pl-5">
                    <span className="font-mono text-xs font-semibold text-foreground">{t.id}</span>
                    <span className="block text-xs text-muted-foreground">{formatDate(t.date)}</span>
                  </TableCell>
                  <TableCell className="max-w-56">
                    <span className="block truncate font-medium text-foreground">{book?.title ?? 'Listing dihapus'}</span>
                    <span className="block text-xs text-muted-foreground">{getSeller(t.counterpartId)?.name}</span>
                  </TableCell>
                  <TableCell className="capitalize">{t.role}</TableCell>
                  <TableCell>{methods[t.method]}</TableCell>
                  <TableCell className="text-right font-semibold">{formatRupiah(t.amount)}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{formatRupiah(t.serviceFee)}</TableCell>
                  <TableCell className="pr-5">
                    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', st.className)}>{st.label}</span>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

export function ProfilePanel() {
  const { profile } = useDemoState()
  const { user } = useAuth()
  const [accountProfile, setAccountProfile] = useState<DemoProfile | null>(null)
  useEffect(() => {
    let active = true
    if (user) {
      setAccountProfile(null)
      getProfile(user.id).then((row) => {
        if (active) setAccountProfile(row ? { name: row.full_name, campus: row.campus, major: row.major, city: row.city, whatsapp: row.whatsapp ?? '', bio: row.bio ?? '' } : { name: String(user.user_metadata?.full_name ?? ''), campus: String(user.user_metadata?.campus ?? ''), major: '', city: '', whatsapp: '', bio: '' })
      }).catch((error) => toast.error(error instanceof Error ? error.message : 'Profil gagal dimuat.'))
    } else setAccountProfile(null)
    return () => { active = false }
  }, [user?.id])
  if (user && !accountProfile) return <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">Memuat profil akun…</p>
  return <ProfileForm key={JSON.stringify(accountProfile ?? profile)} profile={accountProfile ?? profile} userId={user?.id} />
}

function ProfileForm({ profile, userId }: { profile: DemoProfile; userId?: string }) {
  const [values, setValues] = useState(profile)
  const [errors, setErrors] = useState<Partial<Record<keyof DemoProfile, string>>>({})

  const field = (key: keyof DemoProfile) => ({
    id: `profile-${key}`,
    value: values[key],
    'aria-invalid': Boolean(errors[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((v) => ({ ...v, [key]: e.target.value }))
      setErrors((er) => ({ ...er, [key]: undefined }))
    },
  })

  return (
    <form
      noValidate
      className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-7"
      onSubmit={(e) => {
        e.preventDefault()
        const next: typeof errors = {}
        if (values.name.trim().length < 3) next.name = 'Nama minimal 3 karakter.'
        if (values.campus.trim().length < 2) next.campus = 'Isi nama kampus.'
        if (values.city.trim().length < 2) next.city = 'Isi kota.'
        if (values.whatsapp && !/^(\+?62|0)8\d{7,12}$/.test(values.whatsapp.replace(/[\s-]/g, ''))) {
          next.whatsapp = 'Format: 08xxxxxxxxxx.'
        }
        setErrors(next)
        if (Object.keys(next).length > 0) return
        const normalized = { ...values, name: values.name.trim(), campus: values.campus.trim(), city: values.city.trim() }
        if (userId) {
          void saveProfile(userId, normalized).then(() => toast.success('Profil akun tersimpan di database.')).catch((error) => toast.error(error instanceof Error ? error.message : 'Profil gagal disimpan.'))
        } else {
          demoActions.updateProfile(normalized)
          toast.success('Profil DEMO disimpan di perangkat ini.')
        }
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nama lengkap" error={errors.name} htmlFor="profile-name">
          <Input {...field('name')} autoComplete="name" />
        </Field>
        <Field label="Kampus" error={errors.campus} htmlFor="profile-campus">
          <Input {...field('campus')} />
        </Field>
        <Field label="Program studi & angkatan" htmlFor="profile-major">
          <Input {...field('major')} />
        </Field>
        <Field label="Kota" error={errors.city} htmlFor="profile-city">
          <Input {...field('city')} />
        </Field>
        <Field label="Nomor WhatsApp" error={errors.whatsapp} htmlFor="profile-whatsapp" hint="Hanya ditampilkan di listing milikmu.">
          <Input {...field('whatsapp')} inputMode="tel" placeholder="0812xxxxxxxx" />
        </Field>
        <Field label="Bio singkat" htmlFor="profile-bio" className="sm:col-span-2">
          <Textarea {...field('bio')} rows={3} />
        </Field>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-6">
        <Button type="submit" className="bg-brand hover:bg-brand/90">Simpan profil</Button>
        {!userId && <Button type="button" variant="ghost" onClick={() => { demoActions.reset(); toast('Data demo dikembalikan ke kondisi awal') }}>Reset data demo</Button>}
      </div>
    </form>
  )
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  hint?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

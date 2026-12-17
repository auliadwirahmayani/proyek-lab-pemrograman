import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Flag, MessageSquareText, Repeat2 } from 'lucide-react'
import { toast } from 'sonner'
import { BookCover } from '@/components/book-cover'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { CURRENT_USER_ID, type Book, type Seller } from '@/data/fixtures'
import { demoActions, useAllBooks, useDemoState } from '@/lib/demo-store'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { createExchangeRequest, listExchangeRequests } from '@/lib/repository'

export function MessageDialog({ book, seller }: { book: Book; seller?: Seller }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(
    `Halo Kak, apakah buku “${book.title}” masih tersedia? Boleh COD di sekitar ${book.campus}?`,
  )
  const [error, setError] = useState('')

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="h-11 w-full bg-brand hover:bg-brand/90">
          <MessageSquareText />
          Kirim pesan
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pesan ke {seller?.name ?? 'penjual'}</DialogTitle>
          <DialogDescription>
            Tanyakan kondisi buku, harga, atau tempat bertemu. Jangan bagikan data
            pribadi seperti nomor rekening di pesan pertama.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim().length < 10) {
              setError('Tulis pesan minimal 10 karakter.')
              return
            }
            setOpen(false)
            toast.success('Pesan siap dikirim', {
              description:
                'Di mode demo pesan belum terkirim ke penjual. Kotak pesan aktif setelah fitur akun dirilis.',
            })
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="message">Pesan</Label>
            <Textarea
              id="message"
              rows={5}
              value={text}
              aria-invalid={Boolean(error)}
              onChange={(e) => {
                setText(e.target.value)
                setError('')
              }}
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" className="bg-brand hover:bg-brand/90">
              Kirim pesan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ExchangeDialog({ book }: { book: Book }) {
  const all = useAllBooks()
  const { sentRequests } = useDemoState()
  const { user } = useAuth()
  const mine = all.filter((b) => b.sellerId === (user?.id ?? CURRENT_USER_ID) && (user ? !b.isDemo : b.isDemo))
  const [remoteSent, setRemoteSent] = useState<string[]>([])
  useEffect(() => {
    let active = true
    if (user) listExchangeRequests(user.id).then((items) => { if (active) setRemoteSent(items.filter((r) => r.direction === 'keluar' && r.status === 'menunggu').map((r) => r.theirBookId)) }).catch(() => undefined)
    else setRemoteSent([])
    return () => { active = false }
  }, [user?.id])
  const [open, setOpen] = useState(false)
  const [offer, setOffer] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const alreadySent = user ? remoteSent.includes(book.id) : sentRequests.some((r) => r.theirBookId === book.id && r.status === 'menunggu')
  const canRequest = !user || (!book.isDemo && !book.sellerId.startsWith('demo-'))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" variant="outline" className="h-11 w-full" disabled={alreadySent || !canRequest || !user && !book.isDemo}>
          <Repeat2 />
          {alreadySent ? 'Permintaan tukar terkirim' : !canRequest ? 'Listing demo tidak dapat ditukar' : 'Ajukan tukar'}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ajukan tukar buku</DialogTitle>
          <DialogDescription>
            Pilih buku milikmu untuk ditawarkan sebagai ganti “{book.title}”.
            {book.exchangeWish && ` Pemilik sedang mencari: ${book.exchangeWish}.`}
          </DialogDescription>
        </DialogHeader>
        {mine.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Kamu belum punya listing untuk ditawarkan.
            </p>
            <Button asChild className="mt-3 bg-brand hover:bg-brand/90">
              <Link to="/jual">Pasang buku dulu</Link>
            </Button>
          </div>
        ) : (
          <form
            noValidate
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault()
              if (!offer) {
                setError('Pilih satu buku untuk ditawarkan.')
                return
              }
              const message = note.trim() || 'Halo, aku tertarik tukar buku. Bagaimana?'
              if (user) {
                void createExchangeRequest({ offeredBookId: offer, requestedBookId: book.id, ownerId: book.sellerId, note: message }).then(() => {
                  setRemoteSent((current) => [...current, book.id])
                  setOpen(false)
                  toast.success('Permintaan tukar tersimpan di database.', { description: 'Pantau statusnya di Dasbor → Tukar Buku.' })
                }).catch((cause) => toast.error(cause instanceof Error ? cause.message : 'Permintaan tukar gagal dikirim.'))
              } else {
                demoActions.sendExchangeRequest({ id: `tx-req-${Date.now()}`, direction: 'keluar', myBookId: offer, theirBookId: book.id, counterpartId: book.sellerId, note: message, createdAt: new Date().toISOString().slice(0, 10), status: 'menunggu' })
                setOpen(false)
                toast.success('Permintaan tukar DEMO dibuat.', { description: 'Data hanya tersimpan di perangkat ini.' })
              }
            }}
          >
            <RadioGroup
              value={offer}
              onValueChange={(v) => {
                setOffer(v)
                setError('')
              }}
              aria-label="Buku yang ditawarkan"
              className="gap-2"
            >
              {mine.map((b) => (
                <Label
                  key={b.id}
                  htmlFor={`offer-${b.id}`}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-lg border p-3 font-normal transition-colors',
                    offer === b.id ? 'border-brand bg-brand-soft' : 'border-border hover:bg-muted',
                  )}
                >
                  <RadioGroupItem id={`offer-${b.id}`} value={b.id} />
                  <BookCover book={b} className="w-10 shrink-0 rounded-sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      {b.title}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{b.author}</span>
                  </span>
                </Label>
              ))}
            </RadioGroup>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="space-y-2">
              <Label htmlFor="exchange-note">Catatan (opsional)</Label>
              <Textarea
                id="exchange-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Mis. bisa COD di perpustakaan pusat hari Kamis."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button type="submit" className="bg-brand hover:bg-brand/90">
                Kirim permintaan
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

const reportReasons = [
  'Penipuan atau harga tidak wajar',
  'Buku bajakan / fotokopian',
  'Informasi atau foto menyesatkan',
  'Konten tidak pantas',
  'Lainnya',
]

export function ReportDialog({ book }: { book: Book }) {
  const { reported } = useDemoState()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [error, setError] = useState('')
  const done = reported.includes(book.id)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          disabled={done}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-destructive disabled:pointer-events-none disabled:opacity-60"
        >
          <Flag className="size-3.5" aria-hidden="true" />
          {done ? 'Sudah dilaporkan' : 'Laporkan listing'}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Laporkan listing</DialogTitle>
          <DialogDescription>
            Laporan bersifat anonim dan ditinjau oleh tim moderasi BukuBalik.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!reason) {
              setError('Pilih alasan laporan.')
              return
            }
            demoActions.reportBook(book.id)
            setOpen(false)
            toast.success('Terima kasih, laporan dicatat', {
              description: 'Di mode demo laporan disimpan di perangkat ini.',
            })
          }}
        >
          <RadioGroup
            value={reason}
            onValueChange={(v) => {
              setReason(v)
              setError('')
            }}
            aria-label="Alasan laporan"
          >
            {reportReasons.map((r, i) => (
              <div key={r} className="flex items-center gap-2.5">
                <RadioGroupItem id={`reason-${i}`} value={r} />
                <Label htmlFor={`reason-${i}`} className="font-normal">
                  {r}
                </Label>
              </div>
            ))}
          </RadioGroup>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="space-y-2">
            <Label htmlFor="report-detail">Keterangan tambahan (opsional)</Label>
            <Textarea id="report-detail" rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="destructive">
              Kirim laporan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

import { useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  Check,
  HandCoins,
  Leaf,
  MapPin,
  MessageCircle,
  Repeat2,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import { BookCard } from '@/components/book-card'
import { BookCover } from '@/components/book-cover'
import { CategoryIcon } from '@/components/category-icon'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { books, categories, faqs } from '@/data/fixtures'
import { countByCategory, featuredBookIds, getDemoBook } from '@/lib/catalog'
import { useAllBooks } from '@/lib/demo-store'
import { formatRupiah } from '@/lib/format'

export const Route = createFileRoute('/')({
  component: Home,
})

const popularSearches = ['Kalkulus', 'Sugiyono', 'Anatomi', 'Akuntansi', 'Algoritma']

function Home() {
  return (
    <main>
      <Hero />
      <CategoriesSection />
      <FeaturedSection />
      <HowItWorks />
      <Benefits />
      <SellCta />
      <FaqSection />
    </main>
  )
}

function Hero() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const covers = ['anatomi-klinis-snell', 'kalkulus-purcell-jilid-1', 'algoritma-pemrograman-munir']
    .map((id) => getDemoBook(id))
    .filter((b) => b !== undefined)

  return (
    <section className="relative overflow-hidden">
      <div
        className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_70%_30%,black,transparent)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-content items-center gap-14 px-4 pt-14 pb-20 sm:px-6 md:pt-20 lg:grid-cols-[1.08fr_1fr] lg:pb-28">
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-muted-foreground shadow-soft">
            <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
            Marketplace buku kuliah bekas untuk mahasiswa
          </p>
          <h1 className="mt-6 text-[2.6rem] leading-[1.04] font-extrabold tracking-[-0.035em] text-primary sm:text-6xl lg:text-[4.1rem]">
            Buku Lama,
            <br />
            <span className="text-brand">Kesempatan Baru.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
            Jual, beli, dan tukar buku kuliah dengan sesama mahasiswa di kampusmu.
            Hemat sampai setengah harga, dan buku semester lalu tidak lagi
            berdebu di rak.
          </p>

          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              void navigate({ to: '/katalog', search: q.trim() ? { q: q.trim() } : {} })
            }}
            className="mt-8 flex max-w-xl items-center gap-2 rounded-xl border border-border bg-background p-1.5 shadow-lift focus-within:border-brand/40"
          >
            <Search className="ml-3 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="hero-search" className="sr-only">
              Cari judul, penulis, atau kampus
            </label>
            <input
              id="hero-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari judul, penulis, atau kampus…"
              className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
            />
            <Button type="submit" size="lg" className="h-11 bg-brand px-5 hover:bg-brand/90">
              Cari buku
            </Button>
          </form>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Populer:</span>
            {popularSearches.map((term) => (
              <Link
                key={term}
                to="/katalog"
                search={{ q: term }}
                className="rounded-full bg-secondary px-3 py-1 font-medium text-secondary-foreground transition-colors hover:bg-brand-soft hover:text-brand"
              >
                {term}
              </Link>
            ))}
          </div>

          <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-border pt-6">
            <Stat value={`${books.length}`} label="buku contoh" />
            <Stat value="12" label="kampus" />
            <Stat value="48%" label="rata-rata lebih hemat" />
          </dl>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="true">
          <div className="relative mx-auto aspect-[5/4.4] w-full max-w-[520px]">
            <div className="absolute inset-[8%] rounded-[2rem] bg-gradient-to-br from-brand-soft to-secondary" />
            {covers[0] && (
              <BookCover book={covers[0]} className="animate-rise absolute top-[14%] left-[6%] w-[34%] -rotate-[8deg] shadow-lift [animation-delay:200ms]" />
            )}
            {covers[2] && (
              <BookCover book={covers[2]} className="animate-rise absolute top-[22%] right-[6%] w-[33%] rotate-[7deg] shadow-lift [animation-delay:320ms]" />
            )}
            {covers[1] && (
              <BookCover book={covers[1]} className="animate-rise absolute top-[6%] left-1/2 w-[38%] -translate-x-1/2 shadow-[0_30px_60px_-20px_rgb(23_37_84/0.55)] [animation-delay:120ms]" />
            )}

            <div className="animate-rise absolute bottom-[6%] left-0 w-[58%] rounded-xl border border-border bg-background/95 p-3.5 shadow-lift backdrop-blur [animation-delay:480ms]">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-full bg-success-soft text-success">
                  <Repeat2 className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-foreground">Tukar diterima</p>
                  <p className="truncate text-xs text-muted-foreground">
                    Fisika Dasar ↔ Kalkulus Jilid 1
                  </p>
                </div>
              </div>
            </div>
            <div className="animate-rise absolute right-0 bottom-[16%] w-[44%] rounded-xl border border-border bg-background/95 p-3.5 shadow-lift backdrop-blur [animation-delay:600ms]">
              <p className="text-xs text-muted-foreground line-through">{formatRupiah(165000)}</p>
              <p className="text-lg font-extrabold text-primary">{formatRupiah(87500)}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3" /> COD di Stasiun UI
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd className="text-2xl font-extrabold tracking-tight text-primary">{value}</dd>
      <dd className="mt-0.5 text-xs leading-snug text-muted-foreground">{label}</dd>
    </div>
  )
}

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-xl">
        <p className="text-sm font-bold text-brand">{eyebrow}</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-primary sm:text-[2.1rem]">
          {title}
        </h2>
        {description && (
          <p className="mt-3 leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  )
}

function CategoriesSection() {
  const all = useAllBooks()
  const counts = countByCategory(all)
  return (
    <section id="kategori" className="mx-auto max-w-content scroll-mt-20 px-4 py-16 sm:px-6">
      <SectionHeading
        eyebrow="Kategori"
        title="Cari berdasarkan fakultas"
        description="Dari Kalkulus TPB sampai buku merah Farmakologi. Pilih bidangmu, lalu saring berdasarkan kota dan kondisi."
      />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {categories.map((c, i) => (
          <Link
            key={c.id}
            to="/katalog"
            search={{ kategori: c.id }}
            className={`group flex min-h-36 flex-col justify-between rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-soft motion-reduce:transition-none ${i === 0 ? 'col-span-2 bg-primary text-primary-foreground hover:border-primary sm:col-span-1 lg:col-span-2 lg:row-span-2 lg:p-7' : ''}`}
          >
            <span
              className={`grid size-10 place-items-center rounded-lg transition-colors ${i === 0 ? 'bg-white/10 text-white' : 'bg-brand-soft text-brand group-hover:bg-brand group-hover:text-brand-foreground'}`}
            >
              <CategoryIcon id={c.id} className="size-5" />
            </span>
            <span className="mt-6 block">
              <span className={`block font-bold ${i === 0 ? 'text-xl lg:text-2xl' : 'text-sm text-foreground'}`}>
                {i === 0 ? c.name : c.short}
              </span>
              <span className={`mt-1 block text-xs ${i === 0 ? 'text-blue-100/80 lg:text-sm' : 'text-muted-foreground'}`}>
                {i === 0 ? `${c.faculty}. ${c.description}` : c.description}
              </span>
              <span className={`mt-2 block text-xs font-semibold ${i === 0 ? 'text-blue-200' : 'text-brand'}`}>
                {counts.get(c.id) ?? 0} buku
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function FeaturedSection() {
  const all = useAllBooks()
  const featured = featuredBookIds
    .map((id) => all.find((b) => b.id === id))
    .filter((b) => b !== undefined)
  return (
    <section className="bg-muted/60 py-20">
      <div className="mx-auto max-w-content px-4 sm:px-6">
        <SectionHeading
          eyebrow="Pilihan minggu ini"
          title="Buku yang sedang dicari"
          description="Listing paling banyak disimpan mahasiswa dalam tujuh hari terakhir."
          action={
            <Button variant="outline" asChild>
              <Link to="/katalog">
                Lihat semua buku
                <ArrowRight />
              </Link>
            </Button>
          }
        />
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {featured.map((b) => (
            <BookCard key={b.id} book={b} />
          ))}
        </div>
      </div>
    </section>
  )
}

const steps = {
  beli: [
    { icon: Search, title: 'Cari bukunya', text: 'Saring berdasarkan fakultas, kondisi, harga, dan kota kampusmu.' },
    { icon: MessageCircle, title: 'Hubungi penjual', text: 'Tanya kondisi buku lewat pesan atau WhatsApp, lalu sepakati harga.' },
    { icon: MapPin, title: 'Ketemu & bayar', text: 'COD di area kampus atau kirim lewat ekspedisi. Bayar langsung ke penjual.' },
  ],
  jual: [
    { icon: Upload, title: 'Foto & isi detail', text: 'Unggah foto sampul, pilih kategori, kondisi, dan tentukan harga.' },
    { icon: BadgeCheck, title: 'Listing tayang', text: 'Bukumu langsung muncul di katalog dan bisa disimpan calon pembeli.' },
    { icon: HandCoins, title: 'Terima pembeli', text: 'Balas pesan, atur pertemuan, dan tandai buku terjual dari dasbor.' },
  ],
  tukar: [
    { icon: Repeat2, title: 'Pilih buku incaran', text: 'Cari listing berlabel “Bisa tukar” atau “Khusus tukar”.' },
    { icon: BookOpenCheck, title: 'Tawarkan bukumu', text: 'Ajukan tukar dengan salah satu buku dari listing milikmu.' },
    { icon: Check, title: 'Diterima, lalu bertemu', text: 'Pemilik menerima atau menolak dari dasbor. Setelah diterima, atur pertemuan.' },
  ],
}

function HowItWorks() {
  return (
    <section id="cara-kerja" className="mx-auto max-w-content scroll-mt-20 px-4 py-24 sm:px-6">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.4fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            eyebrow="Cara kerja"
            title="Tiga langkah, tanpa ribet"
            description="Beli, jual, atau tukar. Semua berjalan antar mahasiswa, dengan BukuBalik sebagai tempat bertemunya."
          />
        </div>
        <Tabs defaultValue="beli" className="gap-6">
          <TabsList className="h-11 w-full sm:w-fit">
            <TabsTrigger value="beli" className="px-5">Beli</TabsTrigger>
            <TabsTrigger value="jual" className="px-5">Jual</TabsTrigger>
            <TabsTrigger value="tukar" className="px-5">Tukar</TabsTrigger>
          </TabsList>
          {(Object.keys(steps) as (keyof typeof steps)[]).map((key) => (
            <TabsContent key={key} value={key}>
              <ol className="grid gap-4 md:grid-cols-3">
                {steps[key].map((s, i) => (
                  <li key={s.title} className="relative rounded-xl border border-border bg-card p-6 shadow-soft">
                    <span className="absolute top-5 right-5 text-4xl font-extrabold text-secondary">
                      0{i + 1}
                    </span>
                    <span className="grid size-11 place-items-center rounded-lg bg-primary text-primary-foreground">
                      <s.icon className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-8 font-bold text-foreground">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                  </li>
                ))}
              </ol>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  )
}

function Benefits() {
  return (
    <section className="mx-auto max-w-content px-4 sm:px-6">
      <SectionHeading eyebrow="Kenapa BukuBalik" title="Dibuat khusus untuk kehidupan kampus" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6 lg:grid-rows-2">
        <div className="relative overflow-hidden rounded-2xl bg-primary p-8 text-primary-foreground sm:col-span-2 lg:col-span-3 lg:row-span-2">
          <div className="bg-grid absolute inset-0 opacity-20 invert" aria-hidden="true" />
          <div className="relative flex h-full flex-col">
            <HandCoins className="size-7 text-blue-300" aria-hidden="true" />
            <p className="mt-10 text-6xl font-extrabold tracking-tight">48%</p>
            <p className="mt-2 text-lg font-semibold">lebih hemat dari harga toko</p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-blue-100/80">
              Rata-rata selisih harga listing contoh kami dibanding harga baru.
              Uang sisanya bisa untuk fotokopi modul, atau kopi menjelang UAS.
            </p>
            <div className="mt-auto pt-10">
              <div className="flex items-end gap-2" aria-hidden="true">
                {[64, 40, 82, 52, 70, 46, 90].map((h, i) => (
                  <span key={i} className="w-full rounded-t bg-blue-400/40" style={{ height: `${h}px` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
        <Benefit className="sm:col-span-2 lg:col-span-3" icon={MapPin} title="Ketemu di kampus sendiri" text="Saring berdasarkan kota dan kampus, lalu COD di perpustakaan atau kantin fakultas." />
        <Benefit className="lg:col-span-1" icon={Repeat2} title="Tukar tanpa uang" text="Barter buku semester lalu dengan buku yang kamu butuhkan sekarang." />
        <Benefit className="lg:col-span-1" icon={ShieldCheck} title="Ada moderasi" text="Laporkan listing mencurigakan, tim kami yang menindaklanjuti." />
        <Benefit className="sm:col-span-2 lg:col-span-1" icon={Leaf} title="Lebih hijau" text="Satu buku dipakai banyak angkatan, lebih sedikit kertas terbuang." />
      </div>
    </section>
  )
}

function Benefit({
  icon: Icon,
  title,
  text,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  text: string
  className?: string
}) {
  return (
    <div className={`rounded-2xl border border-border bg-card p-6 shadow-soft ${className ?? ''}`}>
      <Icon className="size-6 text-brand" />
      <h3 className="mt-5 font-bold text-foreground">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
    </div>
  )
}

function SellCta() {
  return (
    <section className="mx-auto mt-24 max-w-content px-4 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-brand/15 bg-brand-soft px-8 py-10 md:flex-row md:items-center md:px-12">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-primary sm:text-3xl">
            Punya buku semester lalu?
          </h2>
          <p className="mt-2 text-muted-foreground">
            Pasang listing dalam dua menit. Gratis, tanpa biaya iklan.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" asChild className="bg-brand hover:bg-brand/90">
            <Link to="/jual">
              <Upload />
              Jual buku sekarang
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to="/katalog" search={{ tipe: 'tukar' }}>
              Lihat buku untuk ditukar
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

function FaqSection() {
  return (
    <section id="faq" className="mx-auto max-w-content scroll-mt-20 px-4 pt-24 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.4fr]">
        <SectionHeading
          eyebrow="FAQ"
          title="Pertanyaan yang sering ditanyakan"
          description="Belum menemukan jawabannya? Kirim pesan ke tim kami dari halaman dasbor."
        />
        <Accordion type="single" collapsible defaultValue="item-0" className="rounded-xl border border-border bg-card px-6 shadow-soft">
          {faqs.map((f, i) => (
            <AccordionItem key={f.q} value={`item-${i}`}>
              <AccordionTrigger className="py-5 text-[15px] font-semibold hover:no-underline">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="leading-relaxed text-muted-foreground">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

import { createFileRoute, Link } from '@tanstack/react-router'
import { FlaskConical, SearchX, SlidersHorizontal, X, Search } from 'lucide-react'
import { BookCard } from '@/components/book-card'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet'
import {
  categories,
  conditions,
  type CategoryId,
  type Condition,
} from '@/data/fixtures'
import {
  cities,
  filterBooks,
  getCategory,
  sortLabels,
  type CatalogFilters,
  type SortOption,
} from '@/lib/catalog'
import { useAllBooks } from '@/lib/demo-store'
import { formatRupiah } from '@/lib/format'
import { cn } from '@/lib/utils'

const typeOptions = [
  { value: undefined, label: 'Semua' },
  { value: 'jual', label: 'Dijual' },
  { value: 'tukar', label: 'Bisa ditukar' },
  { value: 'tukar-saja', label: 'Khusus tukar' },
] as const

const priceOptions = [50000, 100000, 150000, 250000]

function pick<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined
}

export const Route = createFileRoute('/katalog')({
  validateSearch: (input: Record<string, unknown>): CatalogFilters => {
    const maks = Number(input.maks)
    return {
      q: typeof input.q === 'string' && input.q ? input.q.slice(0, 100) : undefined,
      kategori: pick<CategoryId>(input.kategori, categories.map((c) => c.id)),
      kondisi: pick<Condition>(input.kondisi, Object.keys(conditions) as Condition[]),
      tipe: pick(input.tipe, ['jual', 'tukar', 'jual-tukar', 'tukar-saja'] as const),
      kota: typeof input.kota === 'string' && input.kota ? input.kota.slice(0, 60) : undefined,
      maks: Number.isSafeInteger(maks) && maks > 0 ? maks : undefined,
      urut: pick<SortOption>(input.urut, Object.keys(sortLabels) as SortOption[]),
    }
  },
  head: () => ({ meta: [{ title: 'Katalog Buku Kuliah Bekas — BukuBalik' }] }),
  component: CatalogPage,
})

function CatalogPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const all = useAllBooks()
  const results = filterBooks(all, search)
  const category = search.kategori ? getCategory(search.kategori) : undefined

  const update = (patch: Partial<CatalogFilters>) =>
    void navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true, resetScroll: false })

  const activeCount = [search.kategori, search.kondisi, search.tipe, search.kota, search.maks].filter(
    Boolean,
  ).length

  return (
    <main className="mx-auto max-w-content px-4 py-10 sm:px-6 md:py-14">
      <div className="flex flex-col gap-6 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-bold text-brand">
            {category ? category.faculty : 'Semua fakultas'}
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
            {category ? category.name : search.tipe === 'tukar' || search.tipe === 'tukar-saja' ? 'Buku untuk ditukar' : 'Katalog buku'}
          </h1>
          <p className="mt-2 text-muted-foreground" aria-live="polite">
            {results.length} buku ditemukan
            {search.q ? ` untuk “${search.q}”` : ''}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row md:w-auto">
          <label className="relative block flex-1 md:w-80">
            <span className="sr-only">Cari buku</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={search.q ?? ''}
              onChange={(e) => update({ q: e.target.value || undefined })}
              placeholder="Judul, penulis, kampus…"
              className="h-10 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30"
            />
          </label>
          <div className="flex gap-2">
            <Select value={search.urut ?? 'terbaru'} onValueChange={(v) => update({ urut: v as SortOption })}>
              <SelectTrigger className="h-10 w-full sm:w-48" aria-label="Urutkan">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(sortLabels) as SortOption[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {sortLabels[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="h-10 lg:hidden">
                  <SlidersHorizontal />
                  Filter
                  {activeCount > 0 && (
                    <span className="grid size-5 place-items-center rounded-full bg-brand text-[11px] text-brand-foreground">
                      {activeCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[88%] max-w-sm overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Filter buku</SheetTitle>
                  <SheetDescription>{results.length} buku cocok dengan filter ini.</SheetDescription>
                </SheetHeader>
                <div className="px-4">
                  <FilterPanel search={search} update={update} allCities={cities(all)} />
                </div>
                <SheetFooter>
                  <SheetClose asChild>
                    <Button className="bg-brand hover:bg-brand/90">Tampilkan {results.length} buku</Button>
                  </SheetClose>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[15rem_1fr]">
        <aside aria-label="Filter" className="hidden lg:block">
          <div className="sticky top-24">
            <FilterPanel search={search} update={update} allCities={cities(all)} />
          </div>
        </aside>

        <div>
          <ActiveFilters search={search} update={update} />
          <p className="mb-5 flex items-start gap-2 rounded-lg border border-warning/20 bg-warning-soft/70 px-3.5 py-2.5 text-xs leading-relaxed text-warning">
            <FlaskConical className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Buku berlabel “Demo” adalah contoh tampilan. Listing yang kamu pasang lewat “Jual Buku” muncul paling atas.
          </p>
          {results.length === 0 ? (
            <div className="grid place-items-center rounded-2xl border border-dashed border-border px-6 py-20 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-secondary text-primary">
                <SearchX className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-foreground">Belum ada buku yang cocok</h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Coba kata kunci lain atau longgarkan filter. Bisa juga kamu yang pertama memasang buku ini.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button variant="outline" asChild>
                  <Link to="/katalog">Hapus semua filter</Link>
                </Button>
                <Button asChild className="bg-brand hover:bg-brand/90">
                  <Link to="/jual">Jual buku</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
              {results.map((b) => (
                <BookCard key={b.id} book={b} />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

type Update = (patch: Partial<CatalogFilters>) => void

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-border py-5 first:pt-0 last:border-0">
      <legend className="mb-3 text-xs font-bold tracking-wider text-muted-foreground uppercase">
        {title}
      </legend>
      {children}
    </fieldset>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-background text-foreground hover:border-brand/40 hover:text-brand',
      )}
    >
      {children}
    </button>
  )
}

function FilterPanel({
  search,
  update,
  allCities,
}: {
  search: CatalogFilters
  update: Update
  allCities: string[]
}) {
  return (
    <div>
      <FilterGroup title="Kategori">
        <div className="-mx-2 flex flex-col">
          {[{ id: undefined, name: 'Semua kategori' }, ...categories].map((c) => {
            const active = search.kategori === c.id
            return (
              <button
                key={c.id ?? 'semua'}
                type="button"
                aria-pressed={active}
                onClick={() => update({ kategori: c.id })}
                className={cn(
                  'rounded-md px-2 py-1.5 text-left text-sm transition-colors',
                  active ? 'bg-brand-soft font-semibold text-brand' : 'text-foreground hover:bg-muted',
                )}
              >
                {c.name}
              </button>
            )
          })}
        </div>
      </FilterGroup>
      <FilterGroup title="Jenis listing">
        <div className="flex flex-wrap gap-2">
          {typeOptions.map((t) => (
            <Chip key={t.label} active={search.tipe === t.value} onClick={() => update({ tipe: t.value })}>
              {t.label}
            </Chip>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Kondisi">
        <div className="flex flex-wrap gap-2">
          <Chip active={!search.kondisi} onClick={() => update({ kondisi: undefined })}>
            Semua
          </Chip>
          {(Object.keys(conditions) as Condition[]).map((c) => (
            <Chip key={c} active={search.kondisi === c} onClick={() => update({ kondisi: c })}>
              {conditions[c].label}
            </Chip>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Harga maksimal">
        <div className="flex flex-wrap gap-2">
          <Chip active={!search.maks} onClick={() => update({ maks: undefined })}>
            Bebas
          </Chip>
          {priceOptions.map((p) => (
            <Chip key={p} active={search.maks === p} onClick={() => update({ maks: p })}>
              ≤ {p / 1000}rb
            </Chip>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Kota">
        <Select value={search.kota ?? 'semua'} onValueChange={(v) => update({ kota: v === 'semua' ? undefined : v })}>
          <SelectTrigger className="w-full" aria-label="Kota">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua kota</SelectItem>
            {allCities.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterGroup>
    </div>
  )
}

function ActiveFilters({ search, update }: { search: CatalogFilters; update: Update }) {
  const chips: { label: string; clear: () => void }[] = []
  if (search.kategori) chips.push({ label: getCategory(search.kategori)?.name ?? '', clear: () => update({ kategori: undefined }) })
  if (search.tipe) chips.push({ label: typeOptions.find((t) => t.value === search.tipe)?.label ?? 'Jual / Tukar', clear: () => update({ tipe: undefined }) })
  if (search.kondisi) chips.push({ label: conditions[search.kondisi].label, clear: () => update({ kondisi: undefined }) })
  if (search.maks) chips.push({ label: `≤ ${formatRupiah(search.maks)}`, clear: () => update({ maks: undefined }) })
  if (search.kota) chips.push({ label: search.kota, clear: () => update({ kota: undefined }) })
  if (chips.length === 0) return null
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <button
          key={c.label}
          type="button"
          onClick={c.clear}
          className="inline-flex items-center gap-1.5 rounded-full bg-secondary py-1 pr-2 pl-3 text-[13px] font-medium text-secondary-foreground hover:bg-brand-soft"
        >
          {c.label}
          <X className="size-3.5" aria-label={`Hapus filter ${c.label}`} />
        </button>
      ))}
      <Link to="/katalog" search={{ q: search.q }} className="ml-1 text-[13px] font-semibold text-brand hover:underline">
        Reset filter
      </Link>
    </div>
  )
}

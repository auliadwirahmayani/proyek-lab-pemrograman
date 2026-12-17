import { useRef, useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ImagePlus, Info, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { BookCover } from '@/components/book-cover'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  CURRENT_USER_ID,
  categories,
  conditions,
  listingTypes,
  type Book,
  type CategoryId,
  type Condition,
  type CoverStyle,
  type ListingType,
} from '@/data/fixtures'
import { demoActions, useAllBooks, useHydrated, useRemoteBooksReady } from '@/lib/demo-store'
import { formatRupiah } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { createBook, updateBook } from '@/lib/repository'

export const Route = createFileRoute('/jual')({
  validateSearch: (input: Record<string, unknown>): { edit?: string } => ({
    edit: typeof input.edit === 'string' && input.edit ? input.edit : undefined,
  }),
  head: () => ({ meta: [{ title: 'Jual Buku — BukuBalik' }] }),
  component: SellPage,
})

const coverPresets: CoverStyle[] = [
  { bg: '#172554', fg: '#ffffff', accent: '#60a5fa', motif: 'wave' },
  { bg: '#0f766e', fg: '#f0fdfa', accent: '#5eead4', motif: 'bars' },
  { bg: '#7f1d1d', fg: '#fff7ed', accent: '#fca5a5', motif: 'rings' },
  { bg: '#a16207', fg: '#fffbeb', accent: '#fde68a', motif: 'dots' },
  { bg: '#1e293b', fg: '#e2e8f0', accent: '#38bdf8', motif: 'grid' },
  { bg: '#831843', fg: '#fdf2f8', accent: '#f9a8d4', motif: 'diagonal' },
]

const digits = /^\d+$/
const thisYear = 2026

const schema = z
  .object({
    title: z.string().trim().min(3, 'Judul minimal 3 karakter.').max(140),
    author: z.string().trim().min(3, 'Isi nama penulis.').max(140),
    publisher: z.string().trim().min(2, 'Isi nama penerbit.').max(80),
    edition: z.string().trim().max(40),
    year: z
      .string()
      .regex(/^\d{4}$/, 'Tahun 4 digit, mis. 2019.')
      .refine((v) => Number(v) >= 1950 && Number(v) <= thisYear, 'Tahun tidak valid.'),
    category: z.enum(categories.map((c) => c.id) as [CategoryId, ...CategoryId[]], {
      message: 'Pilih kategori.',
    }),
    condition: z.enum(['seperti-baru', 'baik', 'cukup'], { message: 'Pilih kondisi buku.' }),
    listingType: z.enum(['jual', 'tukar', 'jual-tukar']),
    price: z.string().trim(),
    originalPrice: z
      .string()
      .trim()
      .refine((v) => v === '' || digits.test(v), 'Hanya angka.'),
    exchangeWish: z.string().trim().max(160),
    description: z.string().trim().min(30, 'Deskripsi minimal 30 karakter.').max(2000),
    conditionNotes: z.string().trim().max(300),
    city: z.string().trim().min(2, 'Isi kota.').max(60),
    campus: z.string().trim().min(2, 'Isi nama kampus.').max(80),
    whatsapp: z
      .string()
      .trim()
      .refine((v) => v === '' || /^(\+?62|0)8\d{7,12}$/.test(v.replace(/[\s-]/g, '')), 'Format: 08xxxxxxxxxx.'),
  })
  .superRefine((v, ctx) => {
    if (v.listingType !== 'tukar') {
      if (!digits.test(v.price) || Number(v.price) < 1000) {
        ctx.addIssue({ code: 'custom', path: ['price'], message: 'Isi harga minimal Rp1.000 (angka saja).' })
      } else if (Number(v.price) > 5_000_000) {
        ctx.addIssue({ code: 'custom', path: ['price'], message: 'Harga maksimal Rp5.000.000.' })
      }
    }
    if (v.listingType !== 'jual' && v.exchangeWish.length < 3) {
      ctx.addIssue({ code: 'custom', path: ['exchangeWish'], message: 'Tulis buku yang ingin kamu dapatkan.' })
    }
  })

type Values = z.infer<typeof schema>

const emptyValues: Values = {
  title: '',
  author: '',
  publisher: '',
  edition: '',
  year: '',
  category: undefined as unknown as CategoryId,
  condition: undefined as unknown as Condition,
  listingType: 'jual',
  price: '',
  originalPrice: '',
  exchangeWish: '',
  description: '',
  conditionNotes: '',
  city: '',
  campus: '',
  whatsapp: '',
}

function toValues(b: Book): Values {
  return {
    title: b.title,
    author: b.author,
    publisher: b.publisher,
    edition: b.edition ?? '',
    year: String(b.year),
    category: b.category,
    condition: b.condition,
    listingType: b.listingType,
    price: b.listingType === 'tukar' ? '' : String(b.price),
    originalPrice: b.originalPrice ? String(b.originalPrice) : '',
    exchangeWish: b.exchangeWish ?? '',
    description: b.description,
    conditionNotes: b.conditionNotes,
    city: b.city,
    campus: b.campus,
    whatsapp: b.whatsapp ? `0${b.whatsapp.slice(2)}` : '',
  }
}

function SellPage() {
  const { edit } = Route.useSearch()
  const all = useAllBooks()
  const hydrated = useHydrated()
  const remoteReady = useRemoteBooksReady()
  const { user } = useAuth()
  const editing = edit ? all.find((b) => b.id === edit && b.sellerId === (user?.id ?? CURRENT_USER_ID)) : undefined

  if (edit && !editing) {
    if (!hydrated || !remoteReady) return <main className="min-h-[60svh]" />
    return (
      <main className="mx-auto grid min-h-[60svh] max-w-md place-items-center px-6 text-center">
        <div>
          <h1 className="text-2xl font-extrabold text-primary">Listing tidak bisa diedit</h1>
          <p className="mt-2 text-muted-foreground">Listing ini tidak ditemukan atau bukan milikmu.</p>
          <Button asChild className="mt-6 bg-brand hover:bg-brand/90">
            <Link to="/dasbor" search={{ tab: 'listing' }}>Ke listing saya</Link>
          </Button>
        </div>
      </main>
    )
  }

  return <SellForm key={editing?.id ?? 'baru'} editing={editing} />
}

async function downscale(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, 720 / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.8)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function SellForm({ editing }: { editing?: Book }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const [image, setImage] = useState<string | undefined>(editing?.imageUrl)
  const [imageError, setImageError] = useState('')
  const [imageLoading, setImageLoading] = useState(false)
  const [cover, setCover] = useState<CoverStyle>(editing?.cover ?? coverPresets[0])

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: editing ? toValues(editing) : emptyValues,
  })
  const watched = useWatch({ control: form.control })

  async function onFile(file: File | undefined) {
    setImageError('')
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setImageError('File harus berupa gambar (JPG, PNG, atau WEBP).')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Ukuran gambar maksimal 5 MB.')
      return
    }
    setImageLoading(true)
    try {
      setImage(await downscale(file))
    } catch {
      setImageError('Gambar tidak bisa dibaca. Coba file lain.')
    } finally {
      setImageLoading(false)
    }
  }

  const submit = form.handleSubmit(async (v) => {
    const wa = v.whatsapp.replace(/[\s-]/g, '').replace(/^\+?62|^0/, '62')
    const data: Partial<Book> = {
      title: v.title,
      author: v.author,
      publisher: v.publisher,
      edition: v.edition || undefined,
      year: Number(v.year),
      category: v.category,
      condition: v.condition,
      listingType: v.listingType,
      price: v.listingType === 'tukar' ? 0 : Number(v.price),
      originalPrice: v.originalPrice ? Number(v.originalPrice) : undefined,
      exchangeWish: v.listingType === 'jual' ? undefined : v.exchangeWish,
      description: v.description,
      conditionNotes: v.conditionNotes,
      city: v.city,
      campus: v.campus,
      whatsapp: v.whatsapp ? wa : undefined,
      imageUrl: image,
      cover,
    }
    try {
      if (user) {
        if (editing) {
          await updateBook(editing.id, data)
          toast.success('Perubahan listing tersimpan di database.', { description: v.title })
          void navigate({ to: '/buku/$bookId', params: { bookId: editing.id } })
        } else {
          const created = await createBook(data, user.id)
          toast.success('Listing berhasil dipasang.', { description: v.title })
          void navigate({ to: '/buku/$bookId', params: { bookId: created.id } })
        }
      } else if (editing) {
        demoActions.updateListing(editing.id, data)
        toast.success('Perubahan demo disimpan di perangkat ini.', { description: v.title })
        void navigate({ to: '/buku/$bookId', params: { bookId: editing.id } })
      } else {
        const id = `lst-${Date.now().toString(36)}`
        demoActions.createListing({ ...(data as Book), id, sellerId: CURRENT_USER_ID, postedAt: new Date().toISOString().slice(0, 10), views: 0, saves: 0, status: 'aktif', isDemo: true })
        toast.success('Listing DEMO dibuat di perangkat ini.', { description: v.title })
        void navigate({ to: '/buku/$bookId', params: { bookId: id } })
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Listing gagal disimpan.')
    }
  })

  const type = watched.listingType ?? 'jual'
  const previewPrice = Number(watched.price)

  return (
    <main className="mx-auto max-w-content px-4 py-10 sm:px-6 md:py-14">
      <div className="max-w-2xl">
        <p className="text-sm font-bold text-brand">{editing ? 'Edit listing' : 'Jual buku'}</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
          {editing ? 'Perbarui detail bukumu' : 'Pasang buku dalam dua menit'}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Foto yang jelas dan deskripsi jujur membuat bukumu lebih cepat laku.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={submit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]">
          <fieldset disabled={form.formState.isSubmitting} className="min-w-0 space-y-8">
            <Section title="Foto buku" description="Opsional. Tanpa foto, kami buatkan sampul otomatis dari judulnya.">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    void onFile(e.dataTransfer.files[0])
                  }}
                  className="grid h-44 flex-1 place-items-center rounded-xl border-2 border-dashed border-input bg-muted/60 px-6 text-center transition-colors hover:border-brand/50 hover:bg-brand-soft/50"
                >
                  <span>
                    {imageLoading ? (
                      <Loader2 className="mx-auto size-6 animate-spin text-brand" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="mx-auto size-6 text-brand" aria-hidden="true" />
                    )}
                    <span className="mt-2 block text-sm font-semibold text-foreground">
                      {image ? 'Ganti foto' : 'Klik atau seret foto ke sini'}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">JPG, PNG, WEBP · maks. 5 MB</span>
                  </span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label="Unggah foto buku"
                  onChange={(e) => void onFile(e.target.files?.[0])}
                />
                {image ? (
                  <div className="flex items-start gap-3">
                    <img src={image} alt="Pratinjau foto buku" className="h-44 w-32 rounded-lg object-cover shadow-soft" />
                    <Button type="button" variant="outline" size="icon-sm" aria-label="Hapus foto" onClick={() => setImage(undefined)}>
                      <Trash2 />
                    </Button>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Warna sampul otomatis</p>
                    <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Warna sampul">
                      {coverPresets.map((c) => (
                        <button
                          key={c.bg}
                          type="button"
                          role="radio"
                          aria-checked={cover.bg === c.bg}
                          aria-label={`Warna sampul ${c.bg}`}
                          onClick={() => setCover(c)}
                          className={cn(
                            'size-8 rounded-full ring-offset-2 transition-shadow',
                            cover.bg === c.bg && 'ring-2 ring-brand',
                          )}
                          style={{ backgroundColor: c.bg }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
              {imageError && <p role="alert" className="mt-2 text-sm text-destructive">{imageError}</p>}
            </Section>

            <Section title="Informasi buku">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField form={form} name="title" label="Judul buku" placeholder="Kalkulus Jilid 1" className="sm:col-span-2" />
                <TextField form={form} name="author" label="Penulis" placeholder="Edwin J. Purcell" />
                <TextField form={form} name="publisher" label="Penerbit" placeholder="Erlangga" />
                <TextField form={form} name="edition" label="Edisi (opsional)" placeholder="Edisi 9" />
                <TextField form={form} name="year" label="Tahun terbit" placeholder="2019" inputMode="numeric" />
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Kategori</FormLabel>
                      <Select value={field.value ?? ''} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Pilih kategori" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </Section>

            <Section title="Kondisi">
              <FormField
                control={form.control}
                name="condition"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="sr-only">Kondisi buku</FormLabel>
                    <div role="radiogroup" aria-label="Kondisi buku" className="grid gap-3 sm:grid-cols-3">
                      {(Object.keys(conditions) as Condition[]).map((c) => (
                        <button
                          key={c}
                          type="button"
                          role="radio"
                          aria-checked={field.value === c}
                          onClick={() => field.onChange(c)}
                          className={cn(
                            'rounded-xl border p-4 text-left transition-colors',
                            field.value === c ? 'border-brand bg-brand-soft ring-1 ring-brand' : 'border-border hover:border-brand/40',
                          )}
                        >
                          <span className="block text-sm font-bold text-foreground">{conditions[c].label}</span>
                          <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{conditions[c].description}</span>
                        </button>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="mt-5">
                <TextField form={form} name="conditionNotes" label="Catatan kondisi (opsional)" placeholder="Mis. ada stabilo di bab 2, sampul sedikit tertekuk." textarea rows={2} />
              </div>
            </Section>

            <Section title="Harga & tukar">
              <FormField
                control={form.control}
                name="listingType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Jenis listing</FormLabel>
                    <div role="radiogroup" aria-label="Jenis listing" className="inline-flex w-full rounded-lg bg-muted p-1 sm:w-auto">
                      {(Object.keys(listingTypes) as ListingType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          role="radio"
                          aria-checked={field.value === t}
                          onClick={() => field.onChange(t)}
                          className={cn(
                            'flex-1 rounded-md px-4 py-2 text-sm font-semibold transition-colors sm:flex-none',
                            field.value === t ? 'bg-background text-primary shadow-soft' : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {t === 'jual' ? 'Jual saja' : t === 'tukar' ? 'Tukar saja' : 'Jual atau tukar'}
                        </button>
                      ))}
                    </div>
                  </FormItem>
                )}
              />
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {type !== 'tukar' && (
                  <>
                    <TextField form={form} name="price" label="Harga jual (Rp)" placeholder="85000" inputMode="numeric" description="Angka saja, tanpa titik." />
                    <TextField form={form} name="originalPrice" label="Harga baru (opsional)" placeholder="165000" inputMode="numeric" description="Ditampilkan sebagai perbandingan hemat." />
                  </>
                )}
                {type !== 'jual' && (
                  <TextField form={form} name="exchangeWish" label="Ingin ditukar dengan" placeholder="Fisika Dasar Jilid 2 atau buku Termodinamika" className="sm:col-span-2" />
                )}
              </div>
            </Section>

            <Section title="Deskripsi">
              <TextField form={form} name="description" label="Ceritakan bukunya" placeholder="Untuk mata kuliah apa, kenapa dijual, kelengkapan, dll." textarea rows={5} />
            </Section>

            <Section title="Lokasi & kontak">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField form={form} name="city" label="Kota" placeholder="Depok" />
                <TextField form={form} name="campus" label="Kampus" placeholder="Universitas Indonesia" />
                <TextField form={form} name="whatsapp" label="Nomor WhatsApp (opsional)" placeholder="0812xxxxxxxx" inputMode="tel" description="Pembeli bisa menghubungimu langsung lewat WhatsApp." className="sm:col-span-2" />
              </div>
            </Section>

            {form.formState.isSubmitted && !form.formState.isValid && (
              <p role="alert" className="text-sm font-medium text-destructive">
                Ada isian yang belum lengkap. Periksa kembali kolom bertanda merah.
              </p>
            )}
            <div className="flex flex-wrap gap-3 border-t border-border pt-6">
              <Button type="submit" size="lg" className="bg-brand hover:bg-brand/90">
                {form.formState.isSubmitting && <Loader2 className="animate-spin" />}
                {editing ? 'Simpan perubahan' : 'Pasang listing'}
              </Button>
              <Button type="button" size="lg" variant="outline" asChild>
                {editing ? (
                  <Link to="/dasbor" search={{ tab: 'listing' }}>Batal</Link>
                ) : (
                  <Link to="/katalog">Batal</Link>
                )}
              </Button>
            </div>
          </fieldset>

          <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Pratinjau listing">
            <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Pratinjau</p>
            <div className="mt-3 rounded-xl border border-border bg-card p-3 shadow-soft">
              <div className="rounded-lg bg-muted p-6">
                <BookCover
                  book={{
                    title: watched.title || 'Judul buku',
                    author: watched.author || 'Nama penulis',
                    publisher: watched.publisher || 'Penerbit',
                    edition: watched.edition || undefined,
                    cover,
                    imageUrl: image,
                  }}
                  className="mx-auto w-[70%] shadow-lift"
                />
              </div>
              <div className="px-1 pt-3 pb-1">
                <p className="text-xs text-muted-foreground">
                  {watched.condition ? conditions[watched.condition].label : 'Kondisi'} · {watched.year || 'Tahun'}
                </p>
                <p className="mt-1 line-clamp-2 font-bold text-foreground">{watched.title || 'Judul buku'}</p>
                <p className="mt-2 font-extrabold text-primary">
                  {type === 'tukar' ? 'Khusus tukar' : previewPrice > 0 ? formatRupiah(previewPrice) : 'Rp —'}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {watched.city || 'Kota'} · {watched.campus || 'Kampus'}
                </p>
              </div>
            </div>
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-muted px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              Mode pratinjau: listing disimpan di perangkat ini dan langsung muncul di katalog
              dan dasbormu. Listing akan tersinkron ke akunmu setelah fitur akun aktif.
            </p>
          </aside>
        </form>
      </Form>
    </main>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-soft sm:p-7">
      <h2 className="font-bold text-foreground">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

type TextName = Exclude<keyof Values, 'category' | 'condition' | 'listingType'>

function TextField({
  form,
  name,
  label,
  placeholder,
  description,
  className,
  textarea,
  rows,
  inputMode,
}: {
  form: UseFormReturn<Values>
  name: TextName
  label: string
  placeholder?: string
  description?: string
  className?: string
  textarea?: boolean
  rows?: number
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            {textarea ? (
              <Textarea rows={rows} placeholder={placeholder} {...field} />
            ) : (
              <Input placeholder={placeholder} inputMode={inputMode} {...field} />
            )}
          </FormControl>
          {description && <FormDescription>{description}</FormDescription>}
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

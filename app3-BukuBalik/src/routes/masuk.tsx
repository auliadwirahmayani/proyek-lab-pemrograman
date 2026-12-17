import { useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowRight, BookOpen, Loader2, Repeat2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { LogoMark } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { isSupabaseConfigured, signIn, signUp } from '@/lib/supabase'

export const Route = createFileRoute('/masuk')({
  head: () => ({ meta: [{ title: 'Masuk atau Daftar — BukuBalik' }] }),
  component: AuthPage,
})

function AuthPage() {
  return (
    <main className="mx-auto grid max-w-content gap-10 px-4 py-10 sm:px-6 md:py-16 lg:grid-cols-[1fr_28rem] lg:items-center lg:gap-16">
      <div className="relative hidden overflow-hidden rounded-3xl bg-primary p-10 text-primary-foreground lg:block">
        <div className="bg-grid absolute inset-0 opacity-20 invert" aria-hidden="true" />
        <div className="relative">
          <LogoMark className="size-10" />
          <p className="mt-10 text-4xl leading-tight font-extrabold tracking-tight">Buku Lama,<br />Kesempatan Baru.</p>
          <ul className="mt-10 space-y-5 text-sm text-blue-100/90">
            <li className="flex gap-3"><BookOpen className="size-5 shrink-0 text-blue-300" aria-hidden="true" />Pasang buku kuliah bekas gratis, tanpa biaya iklan.</li>
            <li className="flex gap-3"><Repeat2 className="size-5 shrink-0 text-blue-300" aria-hidden="true" />Tukar buku semester lalu dengan buku semester depan.</li>
            <li className="flex gap-3"><ShieldCheck className="size-5 shrink-0 text-blue-300" aria-hidden="true" />Listing dimoderasi dan bisa dilaporkan oleh komunitas.</li>
          </ul>
        </div>
      </div>
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-primary">Selamat datang</h1>
        <p className="mt-2 text-muted-foreground">Masuk untuk menyimpan wishlist, berjualan, dan mengajukan tukar.</p>
        {!isSupabaseConfigured && <p role="status" className="mt-5 rounded-lg border border-warning/30 bg-warning-soft p-3 text-sm text-foreground">Autentikasi belum aktif. Administrator perlu mengisi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di environment aplikasi.</p>}
        <Tabs defaultValue="masuk" className="mt-8 gap-6">
          <TabsList className="h-11 w-full"><TabsTrigger value="masuk">Masuk</TabsTrigger><TabsTrigger value="daftar">Daftar</TabsTrigger></TabsList>
          <TabsContent value="masuk"><AuthForm mode="masuk" /></TabsContent>
          <TabsContent value="daftar"><AuthForm mode="daftar" /></TabsContent>
        </Tabs>
      </div>
    </main>
  )
}

function AuthForm({ mode }: { mode: 'masuk' | 'daftar' }) {
  const navigate = useNavigate()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setNotice(false)
    const data = new FormData(e.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const password = String(data.get('password') ?? '')
    const name = String(data.get('name') ?? '').trim()
    const campus = String(data.get('campus') ?? '').trim()
    const next: Record<string, string> = {}
    if (mode === 'daftar' && name.length < 3) next.name = 'Nama minimal 3 karakter.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Masukkan email yang valid.'
    if (password.length < 8) next.password = 'Kata sandi minimal 8 karakter.'
    if (mode === 'daftar' && campus.length < 2) next.campus = 'Isi nama kampus.'
    setErrors(next)
    if (Object.keys(next).length || !isSupabaseConfigured) return
    setBusy(true)
    try {
      if (mode === 'masuk') {
        await signIn(email, password)
        toast.success('Berhasil masuk ke BukuBalik.')
        await navigate({ to: '/dasbor' })
      } else {
        const result = await signUp({ email, password, name, campus })
        if (result.access_token) {
          toast.success('Akun berhasil dibuat.')
          await navigate({ to: '/dasbor' })
        } else {
          setNotice(true)
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Terjadi kesalahan. Silakan coba lagi.')
    } finally { setBusy(false) }
  }

  return (
    <form noValidate className="space-y-5" onSubmit={submit}>
      {mode === 'daftar' && <AuthField name="name" label="Nama lengkap" autoComplete="name" error={errors.name} />}
      <AuthField name="email" label="Email kampus" type="email" autoComplete="email" placeholder="nama@kampus.ac.id" error={errors.email} />
      {mode === 'daftar' && <AuthField name="campus" label="Kampus" placeholder="Universitas Diponegoro" error={errors.campus} />}
      <AuthField name="password" label="Kata sandi" type="password" autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'} error={errors.password} />
      {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-success/30 bg-success-soft p-3 text-sm text-foreground">Pendaftaran diterima. Periksa email untuk konfirmasi akun sebelum masuk.</p>}
      <Button type="submit" disabled={busy || !isSupabaseConfigured} size="lg" className="h-11 w-full bg-brand hover:bg-brand/90">
        {busy ? <Loader2 className="animate-spin" /> : null}{mode === 'masuk' ? 'Masuk' : 'Buat akun'}
      </Button>
      <p className="text-center text-xs text-muted-foreground">Dengan melanjutkan, kamu menyetujui penggunaan layanan BukuBalik.</p>
      <p className="text-center text-sm"><Link to="/" className="font-semibold text-brand hover:underline"><ArrowRight className="mr-1 inline size-3.5 rotate-180" />Kembali ke beranda</Link></p>
    </form>
  )
}

function AuthField({ name, label, error, ...props }: { name: string; label: string; error?: string } & React.ComponentProps<'input'>) {
  const id = `auth-${name}`
  return <div className="space-y-2"><Label htmlFor={id}>{label}</Label><Input id={id} name={name} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} required {...props} />{error && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</p>}</div>
}

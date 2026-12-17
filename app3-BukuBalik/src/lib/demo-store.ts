import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useAuth } from './auth'
import { isSupabaseConfigured } from './supabase'
import { listPublicBooks, listExchangeRequests } from './repository'
import {
  books as demoBooks,
  exchangeRequests as demoExchangeRequests,
  type Book,
  type ExchangeRequest,
} from '@/data/fixtures'

/**
 * Penyimpanan sementara di browser (localStorage) untuk mode demo.
 *
 * Wishlist, listing buatan pengguna, keputusan tukar buku, dan laporan disimpan
 * di sini agar semua tombol bisa dicoba sebelum akun dan database aktif.
 * Milestone berikutnya mengganti aksi-aksi di bawah ini dengan panggilan API.
 */

const STORAGE_KEY = 'bukubalik-demo-v1'

export interface DemoProfile {
  name: string
  campus: string
  major: string
  city: string
  whatsapp: string
  bio: string
}

interface DemoState {
  wishlist: string[]
  created: Book[]
  edits: Record<string, Partial<Book>>
  deleted: string[]
  exchangeStatus: Record<string, ExchangeRequest['status']>
  sentRequests: ExchangeRequest[]
  reported: string[]
  profile: DemoProfile
}

const initialState: DemoState = {
  wishlist: ['anatomi-klinis-snell', 'manajemen-pemasaran-kotler'],
  created: [],
  edits: {},
  deleted: [],
  exchangeStatus: {},
  sentRequests: [],
  reported: [],
  profile: {
    name: 'Alya Kusumawardani',
    campus: 'Universitas Indonesia',
    major: 'Ilmu Ekonomi, angkatan 2023',
    city: 'Depok',
    whatsapp: '',
    bio: 'Suka buku ekonomi dan politik. Biasanya bisa COD di Stasiun UI atau Perpustakaan Pusat.',
  },
}

let state: DemoState = initialState
let loaded = false
const listeners = new Set<() => void>()

function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) state = { ...initialState, ...(JSON.parse(raw) as DemoState) }
  } catch {
    state = initialState
  }
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Penyimpanan penuh (mis. gambar terlalu besar): data tetap ada di memori.
  }
}

function setState(updater: (prev: DemoState) => DemoState) {
  load()
  state = updater(state)
  persist()
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      loaded = false
      load()
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot() {
  load()
  return state
}

function getServerSnapshot() {
  return initialState
}

export function useDemoState() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

/** Semua buku: listing buatan pengguna + data demo (dengan suntingan). */
export function useAllBooks() {
  const s = useDemoState()
  const { user } = useAuth()
  const [remoteBooks, setRemoteBooks] = useState<Book[]>([])
  useEffect(() => {
    let active = true
    if (!isSupabaseConfigured) return
    listPublicBooks().then((books) => { if (active) setRemoteBooks(books) }).catch(() => { if (active) setRemoteBooks([]) })
    return () => { active = false }
  }, [user?.id])
  return useMemo(() => {
    const deleted = new Set(s.deleted)
    const fixtures = demoBooks
      .filter((b) => !deleted.has(b.id))
      .map((b) => (s.edits[b.id] ? { ...b, ...s.edits[b.id] } : b))
    return [...s.created.filter((b) => !deleted.has(b.id)), ...remoteBooks, ...fixtures]
  }, [s, remoteBooks])
}

export function useExchangeRequests() {
  const s = useDemoState()
  const { user } = useAuth()
  const [remoteRequests, setRemoteRequests] = useState<ExchangeRequest[]>([])
  useEffect(() => {
    let active = true
    if (user) listExchangeRequests(user.id).then((items) => { if (active) setRemoteRequests(items) }).catch(() => { if (active) setRemoteRequests([]) })
    else setRemoteRequests([])
    return () => { active = false }
  }, [user?.id])
  return useMemo(() => user ? remoteRequests : [...s.sentRequests, ...demoExchangeRequests].map((r) => ({ ...r, status: s.exchangeStatus[r.id] ?? r.status })), [s, user, remoteRequests])
}

export const demoActions = {
  toggleWishlist(id: string): boolean {
    load()
    const added = !state.wishlist.includes(id)
    setState((prev) => {
      return {
        ...prev,
        wishlist: added
          ? [id, ...prev.wishlist]
          : prev.wishlist.filter((w) => w !== id),
      }
    })
    return added
  },
  createListing(book: Book) {
    setState((prev) => ({ ...prev, created: [book, ...prev.created] }))
  },
  updateListing(id: string, patch: Partial<Book>) {
    setState((prev) => {
      if (prev.created.some((b) => b.id === id)) {
        return {
          ...prev,
          created: prev.created.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        }
      }
      return {
        ...prev,
        edits: { ...prev.edits, [id]: { ...prev.edits[id], ...patch } },
      }
    })
  },
  deleteListing(id: string) {
    setState((prev) => ({
      ...prev,
      created: prev.created.filter((b) => b.id !== id),
      deleted: [...prev.deleted, id],
      wishlist: prev.wishlist.filter((w) => w !== id),
    }))
  },
  setExchangeStatus(id: string, status: ExchangeRequest['status']) {
    setState((prev) => ({
      ...prev,
      exchangeStatus: { ...prev.exchangeStatus, [id]: status },
    }))
  },
  sendExchangeRequest(req: ExchangeRequest) {
    setState((prev) => ({ ...prev, sentRequests: [req, ...prev.sentRequests] }))
  },
  reportBook(id: string) {
    setState((prev) => ({
      ...prev,
      reported: prev.reported.includes(id) ? prev.reported : [...prev.reported, id],
    }))
  },
  updateProfile(profile: DemoProfile) {
    setState((prev) => ({ ...prev, profile }))
  },
  reset() {
    setState(() => initialState)
  },
}

const noopSubscribe = () => () => {}

/** `true` setelah komponen berjalan di browser (data localStorage tersedia). */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
}

/** Indicates when the initial remote catalog read has completed for this session. */
export function useRemoteBooksReady() {
  const { user } = useAuth()
  const [ready, setReady] = useState(!isSupabaseConfigured)
  useEffect(() => {
    let active = true
    if (!isSupabaseConfigured) { setReady(true); return }
    setReady(false)
    listPublicBooks().then(() => { if (active) setReady(true) }).catch(() => { if (active) setReady(true) })
    return () => { active = false }
  }, [user?.id])
  return ready
}

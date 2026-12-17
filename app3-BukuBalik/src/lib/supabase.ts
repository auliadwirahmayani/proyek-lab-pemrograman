/** Minimal Supabase Auth + PostgREST client using the public anon key.
 * No service-role secret belongs in browser code. Configure VITE_SUPABASE_URL
 * and VITE_SUPABASE_ANON_KEY in the local environment and Cloudflare Workers Builds (or your local .env).
 */
export interface SupabaseUser {
  id: string
  email?: string
  user_metadata?: Record<string, unknown>
}
export interface SupabaseSession {
  access_token: string
  refresh_token: string
  expires_at?: number
  expires_in?: number
  token_type: string
  user: SupabaseUser
}

const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const storageKey = url ? `sb-${url.replace(/^https?:\/\//, '').split('.')[0]}-auth-token` : 'bukubalik-supabase-session'
const listeners = new Set<(session: SupabaseSession | null) => void>()
let sessionCache: SupabaseSession | null | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

function requireConfig() {
  if (!url || !anonKey) throw new Error('Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.')
}
function readStoredSession(): SupabaseSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SupabaseSession
    return parsed?.access_token && parsed?.refresh_token ? parsed : null
  } catch { return null }
}
function saveSession(session: SupabaseSession | null) {
  sessionCache = session
  if (typeof window !== 'undefined') {
    if (session) window.localStorage.setItem(storageKey, JSON.stringify(session))
    else window.localStorage.removeItem(storageKey)
  }
  listeners.forEach((listener) => listener(session))
}
export function getSession() {
  if (sessionCache === undefined) sessionCache = readStoredSession()
  return sessionCache
}
export function onAuthStateChange(listener: (session: SupabaseSession | null) => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
async function authRequest(path: string, body?: unknown, token?: string, method?: 'POST' | 'GET') {
  requireConfig()
  const response = await fetch(`${url}/auth/v1/${path}`, {
    method: method ?? (body ? 'POST' : 'GET'),
    headers: { apikey: anonKey!, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.msg || payload.message || payload.error_description || 'Permintaan autentikasi gagal.')
  return payload
}
function normalizeSession(value: SupabaseSession): SupabaseSession {
  return { ...value, expires_at: value.expires_at ?? (value.expires_in ? Math.floor(Date.now() / 1000) + value.expires_in : undefined) }
}
export async function signIn(email: string, password: string) {
  const session = normalizeSession(await authRequest('token?grant_type=password', { email, password }) as SupabaseSession)
  saveSession(session)
  return session
}
export async function signUp(input: { email: string; password: string; name: string; campus: string }) {
  const result = await authRequest('signup', { email: input.email, password: input.password, data: { full_name: input.name, campus: input.campus } })
  if (result.access_token) saveSession(normalizeSession(result as SupabaseSession))
  return result as SupabaseSession & { user: SupabaseUser }
}
export async function signOut() {
  const session = getSession()
  if (session) await authRequest('logout', undefined, session.access_token, 'POST').catch(() => undefined)
  saveSession(null)
}
export async function refreshSession() {
  const current = getSession()
  if (!current?.refresh_token) return null
  const refreshed = normalizeSession(await authRequest('token?grant_type=refresh_token', { refresh_token: current.refresh_token }) as SupabaseSession)
  saveSession(refreshed)
  return refreshed
}
export async function getValidAccessToken() {
  const session = getSession()
  if (!session) return null
  if (session.expires_at && session.expires_at * 1000 < Date.now() + 30_000) {
    try { return (await refreshSession())?.access_token ?? null } catch { saveSession(null); return null }
  }
  return session.access_token
}
export async function dbRequest<T>(table: string, options: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; query?: string; body?: unknown; prefer?: string } = {}): Promise<T> {
  requireConfig()
  const token = await getValidAccessToken()
  if (!token) throw new Error('Silakan masuk terlebih dahulu.')
  const response = await fetch(`${url}/rest/v1/${table}${options.query ? `?${options.query}` : ''}`, {
    method: options.method ?? 'GET',
    headers: { apikey: anonKey!, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(options.prefer ? { Prefer: options.prefer } : {}) },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.message || payload?.hint || `Database request gagal (${response.status}).`)
  return payload as T
}

/** Public read access uses the anon key and is constrained by Postgres RLS. */
export async function publicDbRequest<T>(table: string, query = ''): Promise<T> {
  requireConfig()
  const token = await getValidAccessToken()
  const response = await fetch(`${url}/rest/v1/${table}${query ? `?${query}` : ''}`, {
    headers: { apikey: anonKey!, Authorization: `Bearer ${token ?? anonKey!}` },
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.message || `Database request gagal (${response.status}).`)
  return payload as T
}

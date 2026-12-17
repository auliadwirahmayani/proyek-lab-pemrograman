import { createContext, useContext, useEffect, useState } from 'react'
import { getSession, onAuthStateChange, type SupabaseSession, type SupabaseUser } from './supabase'

interface AuthValue { session: SupabaseSession | null; user: SupabaseUser | null; loading: boolean }
const AuthContext = createContext<AuthValue>({ session: null, user: null, loading: true })
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SupabaseSession | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    setSession(getSession())
    setLoading(false)
    return onAuthStateChange((next) => setSession(next))
  }, [])
  return <AuthContext.Provider value={{ session, user: session?.user ?? null, loading }}>{children}</AuthContext.Provider>
}
export function useAuth() { return useContext(AuthContext) }

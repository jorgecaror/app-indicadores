import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'
import type { Tables } from '@/types/database'

export type Profile = Tables<'profiles'>
export type Assignment = Tables<'user_assignments'>

export interface AuthContextValue {
  session: Session | null
  profile: Profile | null
  assignments: Assignment[]
  /** true mientras se resuelve la sesión inicial o el perfil */
  loading: boolean
  isAdmin: boolean
  isSuperAdmin: boolean
  canEdit: boolean
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}

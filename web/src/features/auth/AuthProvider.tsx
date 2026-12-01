import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import { canEditData, isAdminRole } from './roles'
import { AuthContext, type AuthContextValue } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      if (!newSession) queryClient.clear()
    })
    return () => data.subscription.unsubscribe()
  }, [queryClient])

  const userId = session?.user.id
  const profileQuery = useQuery({
    queryKey: ['auth', 'me', userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const [profile, assignments] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId!).maybeSingle(),
        supabase.from('user_assignments').select('*').eq('user_id', userId!),
      ])
      if (profile.error) throw profile.error
      if (assignments.error) throw assignments.error
      return { profile: profile.data, assignments: assignments.data }
    },
  })

  const value = useMemo<AuthContextValue>(() => {
    const profile = profileQuery.data?.profile ?? null
    const activeProfile = profile?.active ? profile : null
    return {
      session,
      profile: activeProfile,
      assignments: profileQuery.data?.assignments ?? [],
      loading: sessionLoading || (!!userId && profileQuery.isPending),
      isAdmin: isAdminRole(activeProfile?.role),
      isSuperAdmin: activeProfile?.role === 'super_admin',
      canEdit: canEditData(activeProfile?.role),
      signOut: async () => {
        await supabase.auth.signOut()
        queryClient.clear()
      },
    }
  }, [session, sessionLoading, userId, profileQuery.data, profileQuery.isPending, queryClient])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

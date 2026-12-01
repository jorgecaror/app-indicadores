import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Alert, Loading } from '@/components/ui'
import { useAuth } from './useAuth'

/** Protege rutas. La seguridad real está en RLS; esto solo controla la navegación. */
export function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { session, profile, loading, isAdmin } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!session || !profile) return <Navigate to="/login" replace state={{ from: location }} />
  if (admin && !isAdmin) {
    return (
      <div className="p-6">
        <Alert>No tienes permisos para acceder a esta sección.</Alert>
      </div>
    )
  }
  return <>{children}</>
}

import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Alert, Loading } from '@/components/ui'
import { supabase } from '@/lib/supabase'

/** Destino del magic link (flujo PKCE): intercambia ?code= por una sesión. */
export function AuthCallbackPage() {
  const navigate = useNavigate()
  const [params] = useState(() => new URLSearchParams(window.location.search))
  const code = params.get('code')
  const [error, setError] = useState<string | null>(params.get('error_description'))
  const handled = useRef(false)

  useEffect(() => {
    if (handled.current || !code || error) return
    handled.current = true
    supabase.auth.exchangeCodeForSession(code).then(({ error: exchangeError }) => {
      if (exchangeError) setError('El enlace es inválido o expiró. Solicita uno nuevo.')
      else navigate('/', { replace: true })
    })
  }, [code, error, navigate])

  if (error) {
    return (
      <div className="mx-auto mt-20 max-w-sm space-y-4 px-4">
        <Alert>{error}</Alert>
        <Link to="/login" className="text-brand-600 text-sm hover:underline">
          Volver al inicio de sesión
        </Link>
      </div>
    )
  }
  if (!code) return <Navigate to="/login" replace />
  return <Loading label="Validando acceso…" />
}

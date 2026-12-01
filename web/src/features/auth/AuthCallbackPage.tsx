import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alert, Loading } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { authErrorMessage } from './authErrors'

/**
 * Destino del magic link. Con flujo implicit la sesión llega en el #fragmento y
 * supabase-js la detecta al iniciar; también se acepta ?code= (PKCE) por compatibilidad.
 */
export function AuthCallbackPage() {
  const navigate = useNavigate()
  const [initial] = useState(() => {
    const search = new URLSearchParams(window.location.search)
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const rawError =
      search.get('error_code') ||
      hash.get('error_code') ||
      search.get('error_description') ||
      hash.get('error_description')
    return { code: search.get('code'), error: rawError ? authErrorMessage(rawError) : null }
  })
  const [error, setError] = useState<string | null>(initial.error)
  const handled = useRef(false)

  useEffect(() => {
    if (handled.current || initial.error) return
    handled.current = true
    const finish = async () => {
      if (initial.code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(initial.code)
        if (exchangeError)
          return setError(authErrorMessage(exchangeError.code ?? exchangeError.message))
      }
      // getSession espera a que supabase-js procese el #fragmento de la URL
      const { data } = await supabase.auth.getSession()
      if (data.session) navigate('/', { replace: true })
      else setError(authErrorMessage('otp_expired'))
    }
    void finish()
  }, [initial, navigate])

  if (error) {
    return (
      <div className="mx-auto mt-20 max-w-sm space-y-4 px-4">
        <Alert>{error}</Alert>
        <Link to="/login" className="text-brand-600 text-sm hover:underline">
          Solicitar un nuevo acceso
        </Link>
      </div>
    )
  }
  return <Loading label="Validando acceso…" />
}

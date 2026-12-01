import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate } from 'react-router'
import { z } from 'zod'
import { Alert, Button, Field, Input } from '@/components/ui'
import { errorMessage } from '@/lib/errors'
import { authCallbackUrl, supabase } from '@/lib/supabase'
import { useAuth } from './useAuth'

const emailSchema = z.object({ email: z.email('Correo inválido').trim().toLowerCase() })
const codeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'El código tiene 6 dígitos'),
})

export function LoginPage() {
  const { session, profile, loading } = useAuth()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const emailForm = useForm<z.infer<typeof emailSchema>>({ resolver: zodResolver(emailSchema) })
  const codeForm = useForm<z.infer<typeof codeSchema>>({ resolver: zodResolver(codeSchema) })

  if (!loading && session && profile) return <Navigate to="/" replace />

  const sendCode = emailForm.handleSubmit(async ({ email }) => {
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: authCallbackUrl() },
    })
    // Mensaje neutro: no revelar si el correo existe o no
    if (error && error.status !== 400 && error.status !== 422) {
      setError(errorMessage(error))
      return
    }
    setSentTo(email)
  })

  const verifyCode = codeForm.handleSubmit(async ({ code }) => {
    setError(null)
    const { error } = await supabase.auth.verifyOtp({ email: sentTo!, token: code, type: 'email' })
    if (error) setError('Código inválido o expirado.')
  })

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">Indicadores</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">Ingresa con tu correo registrado.</p>

        {session && !loading && !profile && (
          <div className="mb-4">
            <Alert variant="warning">
              Tu cuenta no está habilitada. Contacta a un administrador.
            </Alert>
            <Button
              variant="secondary"
              className="mt-2 w-full"
              onClick={() => supabase.auth.signOut()}
            >
              Cerrar sesión
            </Button>
          </div>
        )}

        {error && (
          <div className="mb-4">
            <Alert>{error}</Alert>
          </div>
        )}

        {!sentTo ? (
          <form onSubmit={sendCode} className="space-y-4" noValidate>
            <Field
              label="Correo electrónico"
              htmlFor="email"
              error={emailForm.formState.errors.email?.message}
            >
              <Input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                {...emailForm.register('email')}
              />
            </Field>
            <Button type="submit" className="w-full" loading={emailForm.formState.isSubmitting}>
              Enviar código de acceso
            </Button>
          </form>
        ) : (
          <form onSubmit={verifyCode} className="space-y-4" noValidate>
            <Alert variant="info">
              Si <strong>{sentTo}</strong> está registrado, recibirás un correo con un{' '}
              <strong>enlace de acceso</strong> (válido por 1 hora y de un solo uso). Si el correo
              trae un código de 6 dígitos, también puedes ingresarlo aquí.
            </Alert>
            <Field
              label="Código (opcional)"
              htmlFor="code"
              error={codeForm.formState.errors.code?.message}
            >
              <Input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                {...codeForm.register('code')}
              />
            </Field>
            <Button type="submit" className="w-full" loading={codeForm.formState.isSubmitting}>
              Ingresar
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => setSentTo(null)}>
              Usar otro correo
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

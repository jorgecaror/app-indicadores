import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
// Clave pública: publishable (sb_publishable_…, formato nuevo) o anon (JWT, formato legado / Supabase local)
const anonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined

if (!url || !anonKey) {
  throw new Error(
    'Faltan VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. Copia web/.env.example a web/.env.local.',
  )
}

export const supabase = createClient<Database>(url, anonKey, {
  auth: {
    // Implicit: el magic link funciona aunque se abra en otro navegador/dispositivo
    // (PKCE exige el verificador guardado en el navegador que pidió el acceso). Ver ADR-0009.
    flowType: 'implicit',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true, // toma la sesión desde el #fragmento del callback
  },
})

/** URL absoluta del callback de auth considerando la base de GitHub Pages. */
export function authCallbackUrl(): string {
  return new URL(`${import.meta.env.BASE_URL}auth/callback`, window.location.origin).toString()
}

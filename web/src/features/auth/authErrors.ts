// Traduce códigos/mensajes de error de Supabase Auth a mensajes en español.
const MESSAGES: [RegExp, string][] = [
  [
    /otp_expired|invalid or has expired|flow_state|code verifier|pkce/i,
    'El enlace ya fue usado o expiró. Cada enlace sirve una sola vez y por 1 hora: solicita uno nuevo y abre solo el correo más reciente.',
  ],
  [/access_denied/i, 'Acceso denegado. Solicita un nuevo enlace.'],
  [
    /rate limit|over_email_send_rate_limit|too many/i,
    'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
  ],
]

export function authErrorMessage(raw: string): string {
  return (
    MESSAGES.find(([re]) => re.test(raw))?.[1] ??
    'No fue posible validar el acceso. Solicita un nuevo enlace.'
  )
}

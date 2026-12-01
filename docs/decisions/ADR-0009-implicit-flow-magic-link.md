# ADR-0009: Flujo implicit para el magic link (reemplaza la parte PKCE de ADR-0005)

- **Estado**: Aceptado
- **Fecha**: 2026-12-01

## Contexto
En producción, el primer login del administrador general falló con "Email link is invalid or has expired". Los logs de Auth mostraron que el enlace se verificó con éxito, pero la app nunca canjeó el código por una sesión: con PKCE, el canje requiere el *code verifier* guardado en el navegador que solicitó el acceso. Si el correo se abre en otro navegador o dispositivo (celular, app de correo, otro perfil), el canje falla localmente y el enlace, de un solo uso, queda consumido.

## Decisión
- `flowType: 'implicit'` y `detectSessionInUrl: true`: el enlace entrega la sesión en el `#fragmento` de `/auth/callback` y funciona en cualquier navegador o dispositivo.
- `AuthCallbackPage` mantiene compatibilidad con `?code=` y traduce los errores de Auth al español (`authErrors.ts`).
- El ingreso con código de 6 dígitos (`verifyOtp`) no cambia.
- El ruteo de ADR-0005 (BrowserRouter + 404.html) se mantiene.

## Alternativas consideradas
- Mantener PKCE: exige abrir el enlace en el mismo navegador; mala experiencia para usuarios ocasionales.
- Plantilla con `{{ .TokenHash }}` y `verifyOtp({ token_hash })`: robusta y sin tokens en la URL, pero requiere plantillas personalizadas, que Supabase solo habilita con SMTP propio. Reevaluar al configurar SMTP.

## Consecuencias
- (+) El enlace funciona en cualquier navegador o dispositivo (cubierto por E2E `magic-link.spec.ts`).
- (−) Los tokens viajan en el fragmento de la URL (no se envían al servidor de Pages; supabase-js los elimina de la URL al procesarlos).

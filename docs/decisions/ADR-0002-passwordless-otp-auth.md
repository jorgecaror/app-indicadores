# ADR-0002: Autenticación sin contraseña (OTP / magic link) con lista blanca

- **Estado**: Aceptado
- **Fecha**: 2026-12-01

## Contexto
Las personas se validan por su correo. Son usuarios voluntarios con baja frecuencia de uso; recordar contraseñas genera fricción y soporte.

## Decisión
- Login con `supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } })`: se envía un enlace y un código de 6 dígitos.
- Solo pueden entrar correos creados previamente por un administrador mediante la Edge Function `invite-user` (que usa la API admin de Auth y crea el `profile` con su rol).
- Signup público deshabilitado.
- Se permite ingresar el **código** además del enlace, para quienes abren el correo en otro dispositivo.

## Alternativas consideradas
- Google OAuth: exige cuenta Google a todos.
- Correo + contraseña: más soporte (recuperaciones), menos seguro con usuarios ocasionales.

## Consecuencias
- (+) Sin contraseñas que filtrar o recuperar.
- (−) Depende de la entregabilidad del correo: en producción configurar SMTP propio (el SMTP por defecto de Supabase tiene límites de envío muy bajos).

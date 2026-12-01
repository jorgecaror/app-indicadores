# ADR-0001: Backend Supabase nativo, sin servidor propio

- **Estado**: Aceptado
- **Fecha**: 2026-12-01

## Contexto
El frontend se publica en GitHub Pages, que solo sirve archivos estáticos. Se requiere Postgres en Supabase y un backend en TypeScript. El proyecto debe tener costo operativo mínimo y pocas piezas que mantener.

## Decisión
Usar Supabase como backend completo:
- **Postgres + RLS** para datos y autorización.
- **Funciones SQL/RPC** para agregaciones e informes.
- **Edge Functions (TypeScript/Deno)** solo para operaciones que requieren `service_role` (gestión de usuarios en Auth).
- Una única estaca (tabla `stake` de una fila); no se modela multi-tenant.

## Alternativas consideradas
- **API Node/Express aparte** (Render/Railway/Fly): más control, pero agrega hosting, costo, despliegue y un segundo lugar donde implementar autorización.
- **Multi-estaca**: descartado por el usuario; si se requiere en el futuro, se agregaría `stake_id` a `wards` y a los helpers de RLS.

## Consecuencias
- (+) Costo $0 en plan gratuito, menos infraestructura, seguridad centralizada en la BD.
- (+) Tipos TypeScript generados del esquema (`supabase gen types`).
- (−) La lógica de negocio compleja vive en SQL/PL/pgSQL: se compensa con tests pgTAP.
- (−) El plan gratuito pausa proyectos inactivos tras 7 días: considerar plan pago o un ping programado en producción.

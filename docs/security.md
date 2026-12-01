# Seguridad

## 1. Principios

1. **La base de datos es la única barrera de autorización.** La anon key y el bundle del frontend son públicos; cualquier regla que solo esté en la UI se considera inexistente.
2. **Mínimo privilegio**: cada rol ve y modifica solo lo necesario.
3. **Defensa en profundidad**: RLS + checks/triggers + validación en UI (Zod) + Edge Functions que revalidan al invocador.
4. **Trazabilidad**: todo cambio de datos o configuración queda en `audit_log`.
5. **Sin secretos en el repositorio**: `.env*` ignorados, `service_role` solo en Edge Functions / secretos de CI.

## 2. Roles

| Rol | Etiqueta UI | Alcance |
|---|---|---|
| `super_admin` | Administrador general | Todo. Único en el sistema. Gestiona a los demás administradores. |
| `admin` | Administrador | Todo, **excepto** modificar, desactivar o borrar al administrador general, u otorgar el rol `super_admin`. |
| `ward_editor` | Editor de barrio | Lee y escribe valores de sus barrios asignados (nivel barrio y de todas sus organizaciones). |
| `ward_viewer` | Lector de barrio | Solo lectura de sus barrios asignados. |
| `org_editor` | Editor de organización | Lee y escribe valores solo de sus organizaciones asignadas. |

## 3. Matriz de permisos

| Recurso | super_admin | admin | ward_editor | ward_viewer | org_editor |
|---|---|---|---|---|---|
| Estructura (barrios, organizaciones, tipos) | CRUD | CRUD | R (asignados) | R (asignados) | R (asignados) |
| Indicadores, categorías | CRUD | CRUD | R (activos) | R (activos) | R (activos) |
| Metas | CRUD | CRUD | R (asignados) | R (asignados) | R (asignados) |
| Valores nivel estaca | CRUD | CRUD | — | — | — |
| Valores nivel barrio | CRUD | CRUD | CRUD (asignados) | R (asignados) | — |
| Valores nivel organización | CRUD | CRUD | CRUD (asignados) | R (asignados) | CRUD (asignadas) |
| Perfiles | CRUD | CRUD salvo super_admin | R (propio) | R (propio) | R (propio) |
| Asignaciones | CRUD | CRUD salvo super_admin | R (propias) | R (propias) | R (propias) |
| Gráficos / tableros | CRUD | CRUD | R (si su rol está en `visible_to_roles`) | ídem | ídem |
| Auditoría | R | R | — | — | — |
| Configuración (`app_settings`) | CRUD | CRUD | R | R | R |

> "R (asignados)" = solo filas de los barrios/organizaciones en `user_assignments` del usuario.

## 4. Implementación

- Funciones helper `security definer`, `stable`, con `search_path` fijo: `auth_role()`, `is_admin()`, `is_super_admin()`, `can_read_unit(ward_id, organization_id)`, `can_write_unit(ward_id, organization_id)`. Evitan recursión de RLS en `profiles`.
- Un usuario con `profiles.active = false` no tiene permisos (los helpers devuelven `false`/`null`).
- Protección del administrador general (trigger `protect_super_admin`):
  - Solo un `super_admin` puede crear/actualizar/borrar perfiles con rol `super_admin` o asignar ese rol.
  - El `super_admin` no puede quitarse a sí mismo el rol ni desactivarse (evita quedar sin administrador general). La transferencia se hace con una función explícita `transfer_super_admin(new_user_id)`.
- Usuarios no pueden cambiar su propio `role` ni `active`.
- `audit_log`: sin políticas de INSERT/UPDATE/DELETE para usuarios; el trigger corre como `security definer`.
- Edge Functions: verifican el JWT del invocador, consultan su perfil y exigen `is_admin`; las acciones sobre el `super_admin` exigen `is_super_admin`.

## 5. Autenticación

- OTP / magic link por correo (ADR-0002). `signInWithOtp({ shouldCreateUser: false })`: un correo no registrado no puede crear cuenta.
- Signup público deshabilitado en el proyecto Supabase (`enable_signup = false` salvo vía admin).
- Redirect URLs restringidas a la URL de GitHub Pages y `localhost`.
- Sesión gestionada por supabase-js con flujo implicit para el magic link (ADR-0009); tokens en `localStorage` del navegador.

## 6. Pruebas de seguridad

- Tests pgTAP en `supabase/tests/` por rol: lectura/escritura permitida y denegada, protección del super admin, auditoría inmutable.
- E2E: intento de edición en barrio ajeno debe fallar.
- Antes de cada release: revisión con `/security-review` y checklist OWASP Top 10 relevante (inyección vía RPC, control de acceso, exposición de datos).

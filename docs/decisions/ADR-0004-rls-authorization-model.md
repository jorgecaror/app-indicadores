# ADR-0004: Autorización con RLS basada en rol global + asignaciones

- **Estado**: Aceptado
- **Fecha**: 2026-12-01

## Contexto
Hay un administrador general único, administradores, y usuarios que solo ven/editan su barrio u organización.

## Decisión
- `profiles.role` define el rol global (`super_admin`, `admin`, `ward_editor`, `ward_viewer`, `org_editor`).
- `user_assignments(user_id, ward_id, organization_id?)` define el alcance de los roles no administradores; un usuario puede tener varias asignaciones.
- Helpers `security definer` (`is_admin`, `can_read_unit`, `can_write_unit`) usados por todas las políticas RLS.
- `org_editor` solo ve sus organizaciones (no otras organizaciones del barrio ni los datos de nivel barrio).
- Los valores de nivel estaca solo son visibles y editables por administradores.
- El super admin se protege con trigger y se transfiere solo mediante `transfer_super_admin()`.

## Alternativas consideradas
- Permisos granulares (tabla de permisos por acción): más flexible pero excesivo para 5 perfiles; se puede evolucionar si se necesita.
- Claims personalizados en el JWT: más rápido, pero los cambios de rol no aplican hasta renovar el token.

## Consecuencias
- (+) Una sola fuente de verdad, testeable con pgTAP.
- (−) Cada consulta evalúa helpers; se mitiga con índices en `user_assignments(user_id)` y funciones `stable`.

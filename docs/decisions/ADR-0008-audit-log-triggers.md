# ADR-0008: Auditoría mediante triggers en la base de datos

- **Estado**: Aceptado
- **Fecha**: 2026-12-01

## Contexto
El panel de administración debe mostrar quién ingresó o modificó cada dato y cuándo.

## Decisión
Un trigger genérico `audit_trigger()` (`security definer`) en todas las tablas de datos y configuración inserta en `audit_log` la acción, los datos anteriores y nuevos, los campos cambiados, `auth.uid()` y el correo del usuario. `audit_log` no tiene políticas de escritura para usuarios: es inmutable desde la API.

## Alternativas consideradas
- Registrar desde el frontend: no confiable (se puede omitir).
- Extensión `supa_audit`: menos control sobre el formato (`changed_fields`, correo).

## Consecuencias
- (+) Imposible modificar datos sin dejar rastro, incluso vía API directa.
- (−) Crecimiento de la tabla: índice por `changed_at` y política de retención a definir.

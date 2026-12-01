# Modelo de datos

Esquema `public` en Postgres (Supabase). La fuente de verdad son las migraciones en `supabase/migrations/`; este documento explica la intención. Diagrama ER: [diagrams/er-diagram.md](diagrams/er-diagram.md).

## 1. Estructura organizacional

| Tabla | Descripción | Campos clave |
|---|---|---|
| `stake` | Estaca (una sola fila, ver ADR-0001). | `id`, `name` |
| `wards` | Barrios. | `id`, `name`, `code`, `active`, `sort_order` |
| `organization_types` | Catálogo parametrizable de tipos (Sociedad de Socorro, Cuórum de Élderes, Primaria, Mujeres Jóvenes, Hombres Jóvenes, Escuela Dominical, clases…). | `id`, `name`, `active`, `sort_order` |
| `organizations` | Organización o clase concreta dentro de un barrio. | `id`, `ward_id`, `organization_type_id`, `name`, `active` |

Las unidades se **desactivan** (`active = false`) en lugar de borrarse cuando tienen datos, para preservar el histórico.

## 2. Indicadores

| Tabla | Descripción |
|---|---|
| `indicator_categories` | Agrupación de indicadores para filtros e informes. |
| `indicators` | Definición parametrizable del indicador. |
| `indicator_organization_types` | Tipos de organización a los que aplica un indicador de nivel `organization` (si está vacío, aplica a todos). |
| `indicator_targets` | Metas por indicador, unidad y periodo. |

Campos de `indicators`:

| Campo | Valores | Significado |
|---|---|---|
| `code` | texto único | Identificador corto estable (para exportes). |
| `value_type` | `number` \| `boolean` | Número (con `decimals` de precisión, `unit` opcional, `min_value`/`max_value` opcionales) o Sí/No. |
| `frequency` | `weekly` \| `monthly` \| `quarterly` \| `semiannual` \| `annual` | Frecuencia de **captura**. |
| `capture_level` | `organization` \| `ward` \| `stake` | Nivel en el que se ingresa el dato. |
| `aggregation` | `sum` \| `avg` \| `last` \| `max` \| `min` \| `count_true` \| `pct_true` | Cómo se consolidan valores al agrupar por periodos mayores o unidades superiores. `count_true`/`pct_true` solo para `boolean`. |
| `active`, `sort_order` | | Visibilidad y orden. |

## 3. Valores

`indicator_values` guarda **un valor por indicador, unidad y periodo de captura**.

| Campo | Regla |
|---|---|
| `indicator_id` | FK a `indicators`. |
| `ward_id`, `organization_id` | Identifican la unidad. `organization` ⇒ ambos con valor (`ward_id` se deriva de la organización por trigger); `ward` ⇒ solo `ward_id`; `stake` ⇒ ambos nulos. |
| `period_start` | Fecha de inicio del periodo; el trigger la normaliza con `period_start(fecha, frecuencia)`. |
| `value_numeric` / `value_boolean` | Exactamente uno según `value_type`. |
| `notes` | Comentario opcional. |
| `created_by`, `updated_by`, `created_at`, `updated_at` | Mantenidos por triggers. |

Unicidad: `(indicator_id, ward_id, organization_id, period_start)` con `NULLS NOT DISTINCT`.

## 4. Periodos

Función `period_start(d date, f frequency) → date` (inmutable salvo el inicio de semana):

| Frecuencia | Inicio del periodo |
|---|---|
| `weekly` | Último día de inicio de semana ≤ `d` (configurable en `app_settings.week_start`, por defecto **domingo**). |
| `monthly` | Día 1 del mes. |
| `quarterly` | 1 de ene/abr/jul/oct. |
| `semiannual` | 1 de ene/jul. |
| `annual` | 1 de enero. |

**Agregación** (ADR-0003): un informe se pide en una frecuencia de salida `F ≥ frecuencia del indicador`. Cada valor se asigna al periodo `period_start(period_start_valor, F)` y se consolida con la `aggregation` del indicador. Las semanas se asignan al mes/trimestre según su fecha de inicio. No se permite pedir una frecuencia menor que la de captura.

La RPC `get_indicator_series(p_filters jsonb)` acepta: `indicator_ids[]`, `category_ids[]`, `ward_ids[]`, `organization_ids[]`, `organization_type_ids[]`, `frequency`, `date_from`, `date_to`, `group_by` (`stake` | `ward` | `organization`), `include_targets`. Devuelve filas `(indicator_id, period_start, ward_id, organization_id, value, value_count, target)`.

## 5. Usuarios y permisos

| Tabla | Descripción |
|---|---|
| `profiles` | 1:1 con `auth.users`. `email`, `full_name`, `role`, `active`. |
| `user_assignments` | Barrios u organizaciones asignados a un usuario (`ward_id` obligatorio, `organization_id` opcional). Un usuario puede tener varias. |

Roles (`app_role`): `super_admin` (único, índice parcial), `admin`, `ward_editor`, `ward_viewer`, `org_editor`. Ver [security.md](security.md).

## 6. Informes y configuración

| Tabla | Descripción |
|---|---|
| `chart_definitions` | Gráfico guardado: `name`, `chart_type` (`bar`, `line`, `area`, `pie`, `stacked_bar`, `combo_target`, `heatmap`, `table`), `config jsonb` (mismos filtros que la RPC + opciones visuales), `visible_to_roles app_role[]`. |
| `dashboards` | Tableros: `name`, `description`, `visible_to_roles`, `is_default`. |
| `dashboard_items` | Gráficos dentro de un tablero con posición/tamaño. |
| `app_settings` | Clave/valor jsonb: `week_start`, `timezone`, `stake_display_name`, etc. |

## 7. Auditoría

`audit_log` (ADR-0008): `id`, `table_name`, `record_id`, `action` (`INSERT`/`UPDATE`/`DELETE`), `old_data jsonb`, `new_data jsonb`, `changed_fields text[]`, `changed_by uuid`, `changed_by_email`, `changed_at`. Solo inserción vía trigger; nadie puede actualizar ni borrar registros por la API.

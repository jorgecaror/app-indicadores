# CLAUDE.md

Guía para agentes y desarrolladores que trabajen en este repositorio.

## Proyecto

Plataforma web para registrar y analizar indicadores (semanales a anuales) de una **estaca**, sus **barrios** y sus **organizaciones/clases**. Usuarios asignados ingresan datos; administradores configuran todo (indicadores, usuarios, gráficos, tableros) y auditan los cambios.

- **Frontend**: `web/` — React 19 + Vite 8 + TypeScript (strict) + TanStack Query + React Router + Tailwind v4 + ECharts + ExcelJS. Se publica estático en GitHub Pages.
- **Backend**: `supabase/` — Postgres con RLS, funciones SQL/RPC, triggers de auditoría y una Edge Function (`admin-users`, Deno/TS). No hay servidor propio (ADR-0001).

## Idioma y convenciones

- **Responder siempre en español.** UI y documentación en español; código, tablas, columnas y commits en inglés.
- Commits: Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`).
- Toda decisión relevante → nuevo ADR en `docs/decisions/` (plantilla `ADR-0000-template.md`). No editar ADRs aceptados; reemplazarlos.
- **Al cerrar cada sesión de trabajo**: actualizar `docs/TODO.md` y crear `docs/progress/AAAA-MM-DD-sesion-NN.md` (plantilla `docs/progress/_template.md`).

## Comandos

Desde la raíz:

| Comando | Qué hace |
|---|---|
| `npm run db:start` / `db:stop` | Levanta/detiene Supabase local (Docker). |
| `npm run db:reset` | Recrea la BD local: migraciones + `supabase/seed.sql`. |
| `npm run db:test` | Tests pgTAP (`supabase/tests/`). Requieren el seed. |
| `npm run db:types` | Regenera `web/src/types/database.ts` desde el esquema local. **Ejecutar tras cada migración.** |
| `npm run db:new <nombre>` | Crea una migración nueva. |
| `npm run check` | Lint + typecheck + tests unitarios del frontend. |

Desde `web/`: `npm run dev`, `npm run build`, `npm run lint` (oxlint, sin advertencias permitidas), `npm run typecheck`, `npm test` (Vitest), `npm run test:e2e` (Playwright contra Supabase local), `npm run format`.

Usuarios locales del seed (login por código; el correo llega a Mailpit en http://127.0.0.1:54324): `superadmin@`, `admin@`, `editor.norte@`, `lector.norte@`, `primaria.sur@` — todos `@example.com`.

## Arquitectura (resumen)

- **La seguridad vive en la base de datos.** Toda tabla tiene RLS; helpers `auth_role()`, `is_admin()`, `can_read_unit()`, `can_write_unit()` (security definer). El frontend solo oculta UI. Nunca confiar en checks del cliente.
- Roles: `super_admin` (único, protegido por trigger `protect_profiles`; se traspasa con `transfer_super_admin()`), `admin`, `ward_editor`, `ward_viewer`, `org_editor`. Alcance vía `user_assignments`.
- Periodos: cada indicador tiene `frequency` y `capture_level`. `period_start(fecha, frecuencia)` normaliza; los informes agregan con `get_indicator_series(p_filters jsonb)` (security invoker ⇒ respeta RLS). La lógica de periodos está duplicada en `web/src/lib/periods.ts`: **mantener ambas en sincronía**.
- Auditoría: trigger genérico `audit_trigger()` en todas las tablas de datos/configuración → `audit_log` (inmutable vía API).
- Operaciones con `service_role` solo en `supabase/functions/admin-users` (crear/eliminar usuarios, cambiar correo). Los cambios a `profiles`/`user_assignments` se hacen con el JWT del admin para que queden auditados con autor.

Estructura del frontend: `src/features/<feature>/` (auth, catalog, data-entry, reports, dashboards, admin/*), `src/lib/` (supabase, periods, excel, errors), `src/components/ui/` (primitivas Tailwind).

## Reglas al modificar

- **Esquema**: siempre mediante migración nueva en `supabase/migrations/` (nunca editar migraciones ya aplicadas en producción). Agregar a toda tabla nueva: **GRANT explícito** a `authenticated`/`service_role` (los proyectos Supabase nuevos no otorgan acceso automático a la Data API; el entorno local sí, así que el error solo aparece en producción), RLS, trigger de auditoría y pruebas pgTAP. En la CLI 3.x usar `--remote` para operar sobre producción. Luego `npm run db:types`.
- **Funciones SQL**: `set search_path = ''` y nombres calificados (`public.x`). `security definer` solo cuando sea imprescindible; revocar `execute` a `anon`.
- **Gráficos** (`features/reports/chartOptions.ts`): un solo eje Y; un gráfico por indicador (no mezclar unidades); colores categóricos en orden fijo y asociados a la entidad (`colorIndex`), nunca al rango.
- **React**: el lint (oxlint con reglas del React Compiler) no admite advertencias: preferir estado derivado a `useEffect` + `setState`, y no llamar `new Date()` en render.
- Secretos: nunca commitear `.env*` (salvo `.env.example`) ni la `service_role`.

## Documentación

`docs/README.md` es el índice: arquitectura, modelo de datos, seguridad, ADRs, diagramas, `setup.md` (puesta en marcha y despliegue), `TODO.md` y `progress/`.

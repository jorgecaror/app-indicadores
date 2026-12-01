# Arquitectura

## 1. Objetivo del sistema

Registrar y analizar indicadores de progreso de las unidades de una **estaca**, organizada jerárquicamente:

```
Estaca
└── Barrio (n)
    └── Organización / Clase (n)
```

Personas asignadas a barrios u organizaciones ingresan datos periódicos (semanal, mensual, trimestral, semestral, anual). La estaca (administradores) revisa totales y detalle, construye gráficos e informes, exporta a Excel y audita cada cambio. Todo es parametrizable desde el panel de administración.

## 2. Vista general

```mermaid
flowchart LR
  U[Usuario<br/>navegador] -->|HTTPS| GP[GitHub Pages<br/>SPA React + Vite]
  GP -->|supabase-js<br/>anon key + JWT| API[Supabase API<br/>PostgREST / RPC]
  GP -->|OTP magic link| AUTH[Supabase Auth]
  GP -->|invoke + JWT| EF[Edge Functions<br/>TypeScript/Deno]
  API --> DB[(Postgres<br/>RLS + triggers)]
  AUTH --> DB
  EF -->|service role| DB
  EF -->|invitaciones| AUTH
```

| Componente | Responsabilidad |
|---|---|
| **SPA (web/)** | UI, validación de formularios, gráficos, exportación Excel en el cliente. No contiene lógica de seguridad confiable. |
| **Supabase Auth** | Login sin contraseña (OTP / magic link). Solo usuarios previamente creados por un administrador. |
| **PostgREST + RLS** | CRUD directo desde el cliente. Las políticas RLS son la **única** barrera de autorización. |
| **Funciones SQL (RPC)** | Agregaciones por periodo (`get_indicator_series`), helpers de periodos y permisos. `security invoker` para respetar RLS. |
| **Triggers** | Auditoría genérica (`audit_log`), timestamps, protección del administrador general. |
| **Edge Functions** | Operaciones que requieren `service_role`: invitar/crear usuarios, desactivar usuarios, cambiar correo. Validan que el invocador sea administrador. |

## 3. Decisiones clave

Ver [decisions/](decisions/). Resumen:

- [ADR-0001](decisions/ADR-0001-supabase-native-backend.md) Backend Supabase nativo (sin servidor propio).
- [ADR-0002](decisions/ADR-0002-passwordless-otp-auth.md) Autenticación OTP por correo con lista blanca.
- [ADR-0003](decisions/ADR-0003-periods-and-aggregation.md) Frecuencia por indicador y agregación configurable.
- [ADR-0004](decisions/ADR-0004-rls-authorization-model.md) Modelo de autorización con RLS (roles + asignaciones).
- [ADR-0005](decisions/ADR-0005-spa-routing-github-pages.md) Ruteo SPA en GitHub Pages.
- [ADR-0006](decisions/ADR-0006-charts-echarts.md) Gráficos con Apache ECharts.
- [ADR-0007](decisions/ADR-0007-excel-export-exceljs.md) Exportación Excel en el cliente con ExcelJS.
- [ADR-0008](decisions/ADR-0008-audit-log-triggers.md) Auditoría mediante triggers en la base de datos.
- [ADR-0009](decisions/ADR-0009-implicit-flow-magic-link.md) Flujo implicit para el magic link (reemplaza la parte PKCE de ADR-0005).

## 4. Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 19, Vite 8, TypeScript (strict), React Router, TanStack Query, React Hook Form + Zod 4, Tailwind CSS 4 (componentes propios en `components/ui`), Apache ECharts 6, ExcelJS, date-fns |
| Backend | Supabase: Postgres 17, RLS, PL/pgSQL, Edge Functions (Deno/TypeScript) |
| Calidad | oxlint (incluye reglas del React Compiler), Prettier, Vitest, pgTAP (`supabase test db`), Playwright (E2E con login OTP real vía Mailpit) |
| CI/CD | GitHub Actions: CI (lint, typecheck, test, build), deploy a GitHub Pages, migraciones con aprobación manual |

## 5. Estructura del repositorio

```
/CLAUDE.md                 Guía para agentes / desarrolladores
/docs/                     Documentación (este directorio)
/supabase/
  config.jsonc             Configuración de Supabase local (auth, plantillas de correo)
  migrations/              Migraciones SQL versionadas (fuente de verdad del esquema)
  functions/               Edge Functions (TypeScript/Deno)
  tests/                   Tests pgTAP (RLS, triggers, funciones)
  seed.sql                 Datos de ejemplo para desarrollo local
/web/                      SPA React + Vite
  src/app/                 Router, providers, layout
  src/features/            Módulos por funcionalidad (auth, data-entry, reports, admin/...)
  src/lib/                 Cliente Supabase, periodos, exportación, utilidades
  src/components/          Componentes de UI reutilizables
  src/types/database.ts    Tipos generados desde el esquema (supabase gen types)
/.github/workflows/        CI y despliegue
```

## 6. Flujos principales

- **Login**: ver [diagrams/login-flow.md](diagrams/login-flow.md).
- **Ingreso de datos**: ver [diagrams/data-entry-flow.md](diagrams/data-entry-flow.md).
- **Informes**: el usuario elige filtros → la SPA llama `get_indicator_series(filters)` → Postgres agrega respetando RLS → la SPA dibuja con ECharts y puede exportar exactamente el mismo resultado a Excel.

## 7. Despliegue

- **Frontend**: GitHub Actions construye `web/` con `base` = `/<repo>/` y publica en GitHub Pages en cada push a `main`.
- **Base de datos**: `supabase db push` desde un workflow manual (`workflow_dispatch`) con aprobación de entorno. Nunca se hacen cambios manuales de esquema en producción.
- **Configuración de Supabase**: Site URL y Redirect URLs deben incluir la URL de GitHub Pages y `http://localhost:5173`.

## 8. Entornos y variables

| Variable | Dónde | Pública |
|---|---|---|
| `VITE_SUPABASE_URL` | `web/.env.local`, secreto de Actions | Sí (va en el bundle) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` (o `VITE_SUPABASE_ANON_KEY` en local) | `web/.env.local`, secreto de Actions | Sí (va en el bundle; protegida por RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo secretos de Edge Functions | **No — nunca en el frontend** |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` | Secretos de GitHub Actions (migraciones) | No |

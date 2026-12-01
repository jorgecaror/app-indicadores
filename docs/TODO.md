# TODO — Backlog del proyecto

Fuente de verdad del avance. Marcar `[x]` al completar y registrar el detalle en `progress/`.
Prioridad: 🔴 alta · 🟡 media · 🟢 baja.

## Fase 0 — Fundaciones
- [x] Repositorio git, `.gitignore`, `.editorconfig`, `.gitattributes`
- [x] `CLAUDE.md`, `README.md`
- [x] Documentación: arquitectura, modelo de datos, seguridad, setup, ADR-0001…0008, diagramas Mermaid
- [x] Scaffolding `web/` (Vite + React + TS strict) y `supabase/` (CLI 3.5)
- [x] Tooling: oxlint, Prettier, Vitest, Playwright, husky + lint-staged
- [x] CI (lint, typecheck, tests, build, pgTAP, E2E) y workflows de despliegue (Pages + Supabase)

## Fase 1 — Base de datos
- [x] Migraciones: esquema, helpers de autorización, periodos, auditoría, RLS, RPC de informes
- [x] Protección del administrador general (trigger + `transfer_super_admin` + `bootstrap_super_admin`)
- [x] Seed de desarrollo con usuarios por rol y datos de ejemplo
- [x] Tests pgTAP (32): RLS por rol, validaciones, periodos, auditoría, super admin

## Fase 2 — Auth y usuarios
- [x] Login OTP (código + magic link PKCE), signup deshabilitado
- [x] Guardas de ruta por rol
- [x] Edge Function `admin-users` (crear, cambiar correo, eliminar)
- [x] Administración de usuarios, perfiles, asignaciones y traspaso de super admin

## Fases 3–8 — Funcionalidad
- [x] Estructura: barrios, tipos de organización, organizaciones
- [x] Indicadores: categorías, definición, aplicabilidad por tipo de organización
- [x] Metas por indicador/unidad/periodo
- [x] Ingreso de datos: grilla indicadores × periodos con guardado por celda y validación
- [x] Informes: filtros, 8 tipos de gráfico, un gráfico por indicador, tabla
- [x] Constructor de gráficos y tableros por rol; inicio con tablero predeterminado
- [x] Exportación Excel (resumen, detalle, hoja de filtros) y exportación de auditoría
- [x] Auditoría: listado filtrable, paginado, detalle antes/después

## Pendiente

### Despliegue (requiere acciones del usuario)
- [x] Proyecto Supabase `app-indicadores` (qkrhipvjxaermwuxvmhf): migraciones, Edge Function, `ALLOWED_ORIGINS`
- [x] Repositorio https://github.com/jorgecaror/app-indicadores, Pages habilitado, secretos de build y `SUPABASE_PROJECT_REF`
- [x] Estaca "Estaca Los Cerrillos", configuración inicial y administrador general (jorgeluiscaro@gmail.com)
- [x] CI verde en GitHub (frontend + pgTAP + E2E)
- [ ] 🔴 Supabase → Authentication → URL Configuration (Site URL y Redirect URL de Pages)
- [ ] 🔴 Primer login del administrador general en producción y prueba de crear un usuario (valida la Edge Function en producción)
- [ ] 🔴 Revocar el token de Supabase expuesto en la sesión 01 y generar uno nuevo; cargarlo como secreto `SUPABASE_ACCESS_TOKEN` (y `SUPABASE_DB_PASSWORD`) para el workflow de migraciones
- [ ] 🟡 SMTP propio (desbloquea la plantilla con código de 6 dígitos y sube el límite de correos); si no, ajustar el texto del login a "solo enlace"
- [ ] 🟡 Entorno `production` con revisores en GitHub para el workflow de migraciones
- [ ] 🟢 Actualizar actions a versiones con Node 24 (checkout, setup-node, upload-artifact)

### Funcionalidad
- [ ] 🟡 Editar **notas** de un valor desde la grilla de ingreso (hoy solo se muestran)
- [ ] 🟡 Metas: editar valor existente (hoy insertar duplicado da error; se debe eliminar y recrear) y carga masiva
- [ ] 🟡 Carga masiva de valores desde Excel/CSV (plantilla descargable)
- [ ] 🟡 Más de 8 series en un gráfico: agrupar en "Otros" o sugerir filtrar (hoy los colores se repiten)
- [ ] 🟢 Selector múltiple más usable (búsqueda, chips) en filtros y asignaciones
- [ ] 🟢 Indicadores derivados/ponderados (ratios), ver ADR-0003
- [ ] 🟢 Modo oscuro (paleta oscura validada para gráficos)
- [ ] 🟢 Recordatorios por correo a quienes no han ingresado datos del periodo

### Calidad y seguridad
- [ ] 🔴 Revisión de seguridad antes de producción (`/security-review`, OWASP Top 10)
- [ ] 🟡 E2E adicionales: lector de barrio (solo lectura), editor de organización, constructor de gráficos
- [ ] 🟡 Tests de componentes (ValueCell, ReportFiltersForm) con Testing Library
- [ ] 🟡 Reducir el chunk inicial (~650 kB): revisar dependencias y code splitting
- [ ] 🟢 Política de retención de `audit_log`
- [ ] 🟢 Accesibilidad: revisión con axe, navegación por teclado en la grilla

### Documentación
- [ ] 🟡 Manual de usuario (por perfil) en `docs/`

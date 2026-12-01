# Puesta en marcha y despliegue

## 1. Desarrollo local

Requisitos: Node 24+, Docker Desktop en ejecución.

```bash
npm install                  # raíz (Supabase CLI, husky, lint-staged)
npm run db:start             # primera vez descarga imágenes (varios minutos)
cd web && npm install
cp .env.example .env.local   # VITE_SUPABASE_ANON_KEY = ANON_KEY de `npx supabase status -o env`
npm run dev
```

| Servicio local | URL |
|---|---|
| App | http://localhost:5173 |
| API Supabase | http://127.0.0.1:54321 |
| Studio (BD) | http://127.0.0.1:54323 |
| Mailpit (correos/códigos) | http://127.0.0.1:54324 |

Usuarios de prueba del seed (`@example.com`): `superadmin`, `admin`, `editor.norte`, `lector.norte`, `primaria.sur`.

### Verificación

```bash
npm run db:reset && npm run db:test     # raíz: pgTAP (RLS, reglas, auditoría)
cd web
npm run lint && npm run typecheck && npm test
npm run test:e2e                         # Playwright (requiere Supabase local)
```

> Si cambias código de `supabase/functions/` y la función local no se actualiza: `docker restart supabase_edge_runtime_app_indicadores`.

## 2. Producción

### 2.1 Supabase

1. Crear un proyecto en https://supabase.com (región cercana, p. ej. São Paulo).
2. **Authentication → Providers → Email**: habilitado. **Desactivar "Allow new users to sign up"** (solo administradores crean usuarios).
3. **Authentication → URL Configuration**:
   - Site URL: `https://<usuario>.github.io/<repo>/`
   - Redirect URLs: `https://<usuario>.github.io/<repo>/auth/callback`
4. **Authentication → Email Templates → Magic Link**: copiar `supabase/templates/magic_link.html` (incluye enlace y código). La edición de plantillas solo se habilita con SMTP propio (punto 5); sin él, el correo trae solo el enlace y el login funciona igual.
5. **SMTP propio** (recomendado; el SMTP por defecto permite muy pocos correos por hora): Authentication → SMTP Settings (p. ej. Resend, SendGrid, Brevo).
6. Aplicar migraciones y desplegar la Edge Function (desde la raíz, o con el workflow `Deploy Supabase`):
   ```bash
   npx supabase login --token sbp_...      # token de usuario (no de proyecto/organización)
   npx supabase link --project-ref <ref>
   npx supabase db push --remote           # CLI 3.x: sin --remote apunta a la BD local
   npx supabase functions deploy admin-users --remote
   npx supabase secrets set ALLOWED_ORIGINS=https://<usuario>.github.io --remote
   ```
   Para SQL puntual en producción: `npx supabase db query --remote -f archivo.sql`.
   > El seed **no** se aplica en producción.
7. **Datos iniciales** (SQL Editor): crear la estaca y la configuración base:
   ```sql
   insert into public.stake (name) values ('Estaca ...');
   insert into public.app_settings (key, value, description) values
     ('week_start', '0', 'Día de inicio de semana (0 = domingo)'),
     ('timezone', '"America/Santiago"', 'Zona horaria'),
     ('stake_display_name', '"Estaca ..."', 'Nombre visible');
   ```
8. **Administrador general**: Authentication → Users → *Add user* (correo, sin contraseña; marcar "Auto confirm"). Luego en SQL Editor:
   ```sql
   select public.bootstrap_super_admin('correo@dominio.com', 'Nombre Apellido');
   ```
   Desde ese momento, el administrador general crea al resto de usuarios desde la app.

### 2.2 GitHub

1. Crear el repositorio y subir el código.
2. **Settings → Pages → Source: GitHub Actions**.
3. **Settings → Secrets and variables → Actions**:
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (para el build de Pages; son públicos por diseño, protegidos por RLS).
   - `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` (para el workflow de migraciones).
4. **Settings → Environments → production**: agregar revisores obligatorios (aprobación manual de migraciones).
5. Cada push a `main` ejecuta CI y publica el frontend. Las migraciones se aplican con *Actions → Deploy Supabase → Run workflow*.

## 3. Operación

- **Plan gratuito de Supabase**: pausa el proyecto tras 7 días sin actividad. Para uso continuo considerar el plan Pro o un ping programado.
- **Respaldos**: el plan Pro incluye backups diarios; en plan gratuito exportar periódicamente (`npx supabase db dump`).
- **Auditoría**: `audit_log` crece con cada cambio; definir política de retención (ver TODO).

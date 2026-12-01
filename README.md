# Plataforma de Indicadores

Registro y análisis de indicadores semanales, mensuales, trimestrales, semestrales y anuales para una estaca, sus barrios y sus organizaciones/clases.

- Ingreso de datos por unidad con permisos por barrio u organización.
- Informes con filtros, múltiples tipos de gráfico y exportación a Excel.
- Panel de administración: usuarios y perfiles, estructura, indicadores, metas, gráficos, tableros, configuración y auditoría.

**Stack**: React + Vite + TypeScript (GitHub Pages) · Supabase (Postgres + RLS + Edge Functions).

## Inicio rápido (desarrollo local)

Requisitos: Node 24+, Docker Desktop.

```bash
npm install                 # raíz: Supabase CLI y hooks de git
npm run db:start            # levanta Supabase local (migraciones + seed)
cd web && npm install
cp .env.example .env.local  # completar VITE_SUPABASE_ANON_KEY con `npx supabase status`
npm run dev                 # http://localhost:5173
```

Ingresa con `admin@example.com` y revisa el código en Mailpit: http://127.0.0.1:54324.

Más detalles, despliegue a producción y alta del administrador general: [docs/setup.md](docs/setup.md). Documentación completa: [docs/](docs/README.md).

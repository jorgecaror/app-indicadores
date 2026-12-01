# Flujo de ingreso de datos e informe

```mermaid
sequenceDiagram
  autonumber
  actor U as Editor
  participant SPA
  participant DB as Postgres (RLS)

  U->>SPA: Selecciona unidad (barrio/organización) y periodo
  SPA->>DB: select indicators activos aplicables + indicator_values del periodo
  DB-->>SPA: Solo filas permitidas por can_read_unit
  U->>SPA: Edita valores en la grilla
  SPA->>SPA: Valida con Zod (tipo, rango, decimales)
  SPA->>DB: upsert indicator_values
  DB->>DB: trigger normaliza period_start, set updated_by
  DB->>DB: RLS can_write_unit
  DB->>DB: audit_trigger → audit_log
  DB-->>SPA: OK / error de permisos
```

```mermaid
flowchart LR
  F[Filtros: unidades, indicadores,<br/>categoría, frecuencia, rango] --> RPC[get_indicator_series]
  RPC -->|RLS + agregación| R[(Filas)]
  R --> T[Tabla]
  R --> G[Gráfico ECharts]
  R --> X[Exportar Excel<br/>hojas Datos + Filtros]
```

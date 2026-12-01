// Transformaciones puras de filas de get_indicator_series a estructuras de tabla y gráfico.
import { periodLabel, resolveRelativeRange } from '@/lib/periods'
import type { ReportFilters, SeriesRow } from './types'

export interface LabelContext {
  indicators: Map<
    string,
    { name: string; unit: string | null; decimals: number; value_type: string }
  >
  wards: Map<string, { name: string }>
  organizations: Map<string, { name: string }>
  stakeName: string
}

/** Filtros listos para la RPC: resuelve rango relativo y quita claves vacías. */
export function toRpcFilters(
  filters: ReportFilters,
  today = new Date(),
  weekStart = 0,
): Record<string, unknown> {
  const { relative_range, ...rest } = filters
  const resolved = relative_range
    ? { ...rest, ...resolveRelativeRange(relative_range, today, weekStart) }
    : rest
  return Object.fromEntries(
    Object.entries(resolved).filter(
      ([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0),
    ),
  )
}

export function unitLabel(
  row: Pick<SeriesRow, 'ward_id' | 'organization_id'>,
  ctx: LabelContext,
): string {
  if (row.organization_id) {
    const ward = row.ward_id ? ctx.wards.get(row.ward_id)?.name : undefined
    const org = ctx.organizations.get(row.organization_id)?.name ?? 'Organización'
    return ward ? `${ward} · ${org}` : org
  }
  if (row.ward_id) return ctx.wards.get(row.ward_id)?.name ?? 'Barrio'
  return ctx.stakeName
}

export function seriesKey(row: SeriesRow): string {
  return `${row.indicator_id}|${row.ward_id ?? ''}|${row.organization_id ?? ''}`
}

export interface ChartSeries {
  key: string
  name: string
  indicatorId: string
  values: (number | null)[]
  targets: (number | null)[]
}

export interface ChartData {
  /** Inicios de periodo ordenados (eje X) */
  periods: string[]
  periodLabels: string[]
  series: ChartSeries[]
}

/** Pivotea filas a matriz periodos × series. */
export function buildChartData(rows: SeriesRow[], ctx: LabelContext): ChartData {
  const periodSet = new Set<string>()
  const freqByPeriod = new Map<string, SeriesRow['frequency']>()
  for (const r of rows) {
    periodSet.add(r.period_start)
    freqByPeriod.set(r.period_start, r.frequency)
  }
  const periods = [...periodSet].sort()
  const index = new Map(periods.map((p, i) => [p, i]))
  const multipleIndicators = new Set(rows.map((r) => r.indicator_id)).size > 1

  const seriesMap = new Map<string, ChartSeries>()
  for (const r of rows) {
    const key = seriesKey(r)
    let s = seriesMap.get(key)
    if (!s) {
      const unit = unitLabel(r, ctx)
      const indicator = ctx.indicators.get(r.indicator_id)?.name ?? 'Indicador'
      s = {
        key,
        indicatorId: r.indicator_id,
        name: multipleIndicators ? `${indicator} — ${unit}` : unit,
        values: periods.map(() => null),
        targets: periods.map(() => null),
      }
      seriesMap.set(key, s)
    }
    const i = index.get(r.period_start)!
    s.values[i] = r.value === null ? null : Number(r.value)
    s.targets[i] = r.target === null ? null : Number(r.target)
  }

  return {
    periods,
    periodLabels: periods.map((p) => periodLabel(p, freqByPeriod.get(p)!)),
    series: [...seriesMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'es')),
  }
}

export function formatValue(value: number | null | undefined, decimals = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return value.toLocaleString('es-CL', {
    maximumFractionDigits: decimals,
    minimumFractionDigits: 0,
  })
}

/** Porcentaje de cumplimiento de meta, o null si no hay meta válida. */
export function achievement(value: number | null, target: number | null): number | null {
  if (value === null || target === null || target === 0) return null
  return Math.round((value / target) * 1000) / 10
}

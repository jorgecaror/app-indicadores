import type { Frequency, RelativeRange } from '@/lib/periods'
import type { Enums } from '@/types/database'

export type GroupBy = 'stake' | 'ward' | 'organization'
export type ChartType = Enums<'chart_type'>

/** Filtros de informe; se envían tal cual a la RPC get_indicator_series (salvo relative_range). */
export interface ReportFilters {
  indicator_ids?: string[]
  category_ids?: string[]
  ward_ids?: string[]
  organization_ids?: string[]
  organization_type_ids?: string[]
  frequency?: Frequency
  date_from?: string
  date_to?: string
  /** Si está presente, reemplaza date_from/date_to al momento de consultar. */
  relative_range?: RelativeRange
  group_by: GroupBy
  include_targets?: boolean
}

/** Configuración guardada en chart_definitions.config */
export interface ChartConfig {
  filters: ReportFilters
  options?: {
    show_labels?: boolean
  }
}

export interface SeriesRow {
  indicator_id: string
  frequency: Frequency
  period_start: string
  period_end: string
  ward_id: string | null
  organization_id: string | null
  value: number | null
  value_count: number
  target: number | null
}

export const CHART_TYPE_LABELS: Record<ChartType, string> = {
  bar: 'Barras',
  line: 'Líneas',
  area: 'Áreas',
  stacked_bar: 'Barras apiladas',
  pie: 'Torta (total del rango)',
  combo_target: 'Real vs. meta',
  heatmap: 'Mapa de calor',
  table: 'Tabla',
}

export const GROUP_BY_LABELS: Record<GroupBy, string> = {
  stake: 'Total estaca',
  ward: 'Por barrio',
  organization: 'Por organización',
}

export const AGGREGATION_LABELS: Record<Enums<'aggregation_method'>, string> = {
  sum: 'Suma',
  avg: 'Promedio',
  last: 'Último valor',
  max: 'Máximo',
  min: 'Mínimo',
  count_true: 'Cantidad de "Sí"',
  pct_true: '% de "Sí"',
}

export const CAPTURE_LEVEL_LABELS: Record<Enums<'capture_level'>, string> = {
  organization: 'Organización / clase',
  ward: 'Barrio',
  stake: 'Estaca',
}

import { FREQUENCY_LABELS, RELATIVE_RANGES } from '@/lib/periods'
import { GROUP_BY_LABELS, type ReportFilters } from './types'

/** Descripción legible de los filtros (para la hoja "Filtros" del Excel). */
export function describeFilters(
  f: ReportFilters,
  names: {
    indicators: Map<string, string>
    wards: Map<string, string>
    organizations: Map<string, string>
  },
): [string, string][] {
  const list = (ids: string[] | undefined, map: Map<string, string>) =>
    ids?.length ? ids.map((id) => map.get(id) ?? id).join(', ') : 'Todos'
  return [
    ['Indicadores', list(f.indicator_ids, names.indicators)],
    ['Barrios', list(f.ward_ids, names.wards)],
    ['Organizaciones', list(f.organization_ids, names.organizations)],
    ['Frecuencia', f.frequency ? FREQUENCY_LABELS[f.frequency] : 'La de cada indicador'],
    ['Agrupación', GROUP_BY_LABELS[f.group_by]],
    [
      'Rango',
      f.relative_range
        ? RELATIVE_RANGES[f.relative_range].label
        : `${f.date_from ?? '—'} a ${f.date_to ?? '—'}`,
    ],
    ['Incluye metas', f.include_targets ? 'Sí' : 'No'],
  ]
}

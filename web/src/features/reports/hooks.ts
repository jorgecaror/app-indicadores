import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { unwrap } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/database'
import { byId, useIndicators, useOrganizations, useSettings, useWards } from '../catalog/hooks'
import type { LabelContext } from './series'
import { toRpcFilters } from './series'
import type { ReportFilters, SeriesRow } from './types'

/** Ejecuta get_indicator_series con los filtros dados (RLS aplicado en la BD). */
export function useIndicatorSeries(filters: ReportFilters, enabled = true) {
  const { data: settings } = useSettings()
  const [today] = useState(() => new Date())
  const rpcFilters = useMemo(
    () => toRpcFilters(filters, today, settings?.week_start ?? 0),
    [filters, today, settings?.week_start],
  )
  return useQuery({
    queryKey: ['reports', 'series', rpcFilters],
    enabled: enabled && !!settings,
    queryFn: async () =>
      unwrap(
        await supabase.rpc('get_indicator_series', { p_filters: rpcFilters as Json }),
      ) as unknown as SeriesRow[],
  })
}

/** Contexto de etiquetas y colores estables a partir de los catálogos. */
export function useLabelContext() {
  const { data: indicators } = useIndicators()
  const { data: wards } = useWards()
  const { data: organizations } = useOrganizations()
  const { data: settings } = useSettings()

  return useMemo(() => {
    const ctx: LabelContext = {
      indicators: byId(indicators),
      wards: byId(wards),
      organizations: byId(organizations),
      stakeName: settings?.stake_display_name ?? 'Estaca',
    }
    // Índice estable de color: posición de la entidad en el catálogo completo
    const wardIdx = new Map((wards ?? []).map((w, i) => [w.id, i]))
    const orgIdx = new Map((organizations ?? []).map((o, i) => [o.id, i]))
    const indIdx = new Map((indicators ?? []).map((ind, i) => [ind.id, i]))
    const colorIndex = (key: string) => {
      const [indicatorId, wardId, orgId] = key.split('|')
      if (orgId) return orgIdx.get(orgId) ?? 0
      if (wardId) return wardIdx.get(wardId) ?? 0
      return indIdx.get(indicatorId ?? '') ?? 0
    }
    return { ctx, colorIndex, ready: !!indicators && !!wards && !!organizations }
  }, [indicators, wards, organizations, settings])
}

export interface DetailRow {
  id: string
  indicator_id: string
  ward_id: string | null
  organization_id: string | null
  period_start: string
  value_numeric: number | null
  value_boolean: boolean | null
  notes: string | null
  updated_at: string
}

/** Valores individuales (sin agregar) para exportación de detalle. */
export async function fetchDetail(filters: ReportFilters, weekStart: number): Promise<DetailRow[]> {
  const f = toRpcFilters(filters, new Date(), weekStart) as unknown as ReportFilters
  let q = supabase
    .from('indicator_values')
    .select(
      'id, indicator_id, ward_id, organization_id, period_start, value_numeric, value_boolean, notes, updated_at',
    )
    .order('period_start')
    .limit(50_000)
  if (f.indicator_ids?.length) q = q.in('indicator_id', f.indicator_ids)
  if (f.ward_ids?.length) q = q.in('ward_id', f.ward_ids)
  if (f.organization_ids?.length) q = q.in('organization_id', f.organization_ids)
  if (f.date_from) q = q.gte('period_start', f.date_from)
  if (f.date_to) q = q.lte('period_start', f.date_to)
  return unwrap(await q)
}

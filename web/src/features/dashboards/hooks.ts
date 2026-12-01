import { useQuery } from '@tanstack/react-query'
import { unwrap } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'
import type { ChartConfig } from '../reports/types'

export type ChartDefinition = Omit<Tables<'chart_definitions'>, 'config'> & { config: ChartConfig }
export type Dashboard = Tables<'dashboards'>
export type DashboardItem = Tables<'dashboard_items'>

export const dashboardKeys = {
  charts: ['charts'] as const,
  dashboards: ['dashboards'] as const,
  items: (dashboardId: string) => ['dashboards', dashboardId, 'items'] as const,
}

export function useCharts() {
  return useQuery({
    queryKey: dashboardKeys.charts,
    queryFn: async () =>
      unwrap(
        await supabase.from('chart_definitions').select('*').order('name'),
      ) as unknown as ChartDefinition[],
  })
}

export function useDashboards() {
  return useQuery({
    queryKey: dashboardKeys.dashboards,
    queryFn: async () =>
      unwrap(
        await supabase
          .from('dashboards')
          .select('*')
          .order('is_default', { ascending: false })
          .order('sort_order')
          .order('name'),
      ),
  })
}

export function useDashboardItems(dashboardId: string | undefined) {
  return useQuery({
    queryKey: dashboardKeys.items(dashboardId ?? ''),
    enabled: !!dashboardId,
    queryFn: async () =>
      unwrap(
        await supabase
          .from('dashboard_items')
          .select('*')
          .eq('dashboard_id', dashboardId!)
          .order('position'),
      ),
  })
}

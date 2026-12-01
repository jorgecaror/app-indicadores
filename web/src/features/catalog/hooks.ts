// Consultas de catálogos compartidas (estructura, indicadores, configuración).
// RLS filtra automáticamente lo que cada usuario puede ver.
import { useQuery } from '@tanstack/react-query'
import { unwrap } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

export type Ward = Tables<'wards'>
export type Organization = Tables<'organizations'>
export type OrganizationType = Tables<'organization_types'>
export type Indicator = Tables<'indicators'>
export type IndicatorCategory = Tables<'indicator_categories'>

export const catalogKeys = {
  wards: ['catalog', 'wards'] as const,
  organizations: ['catalog', 'organizations'] as const,
  organizationTypes: ['catalog', 'organization_types'] as const,
  indicators: ['catalog', 'indicators'] as const,
  indicatorOrgTypes: ['catalog', 'indicator_organization_types'] as const,
  categories: ['catalog', 'categories'] as const,
  settings: ['catalog', 'settings'] as const,
  stake: ['catalog', 'stake'] as const,
}

const STALE = 5 * 60_000

export function useWards() {
  return useQuery({
    queryKey: catalogKeys.wards,
    staleTime: STALE,
    queryFn: async () =>
      unwrap(await supabase.from('wards').select('*').order('sort_order').order('name')),
  })
}

export function useOrganizations() {
  return useQuery({
    queryKey: catalogKeys.organizations,
    staleTime: STALE,
    queryFn: async () =>
      unwrap(await supabase.from('organizations').select('*').order('sort_order').order('name')),
  })
}

export function useOrganizationTypes() {
  return useQuery({
    queryKey: catalogKeys.organizationTypes,
    staleTime: STALE,
    queryFn: async () =>
      unwrap(
        await supabase.from('organization_types').select('*').order('sort_order').order('name'),
      ),
  })
}

export function useIndicators() {
  return useQuery({
    queryKey: catalogKeys.indicators,
    staleTime: STALE,
    queryFn: async () =>
      unwrap(await supabase.from('indicators').select('*').order('sort_order').order('name')),
  })
}

export function useIndicatorOrganizationTypes() {
  return useQuery({
    queryKey: catalogKeys.indicatorOrgTypes,
    staleTime: STALE,
    queryFn: async () => unwrap(await supabase.from('indicator_organization_types').select('*')),
  })
}

export function useCategories() {
  return useQuery({
    queryKey: catalogKeys.categories,
    staleTime: STALE,
    queryFn: async () =>
      unwrap(
        await supabase.from('indicator_categories').select('*').order('sort_order').order('name'),
      ),
  })
}

export interface AppSettings {
  week_start: number
  timezone: string
  stake_display_name: string
}

const DEFAULT_SETTINGS: AppSettings = {
  week_start: 0,
  timezone: 'America/Santiago',
  stake_display_name: 'Estaca',
}

export function useSettings() {
  return useQuery({
    queryKey: catalogKeys.settings,
    staleTime: STALE,
    queryFn: async () => {
      const rows = unwrap(await supabase.from('app_settings').select('*'))
      const values = Object.fromEntries(rows.map((r) => [r.key, r.value]))
      return { ...DEFAULT_SETTINGS, ...values } as AppSettings
    },
  })
}

/** Mapa id → elemento para búsquedas rápidas. */
export function byId<T extends { id: string }>(items: T[] | undefined): Map<string, T> {
  return new Map((items ?? []).map((i) => [i.id, i]))
}

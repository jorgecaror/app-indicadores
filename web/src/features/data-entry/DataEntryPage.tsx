import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Loading,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
} from '@/components/ui'
import { errorMessage, unwrap } from '@/lib/errors'
import {
  addPeriods,
  FREQUENCIES,
  FREQUENCY_LABELS,
  periodEnd,
  periodLabel,
  periodStart,
  type Frequency,
} from '@/lib/periods'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'
import { useAuth } from '../auth/useAuth'
import {
  useCategories,
  useIndicatorOrganizationTypes,
  useIndicators,
  useOrganizations,
  useSettings,
  useWards,
  type Indicator,
} from '../catalog/hooks'
import { CAPTURE_LEVEL_LABELS } from '../reports/types'
import { ValueCell, type CellStatus } from './ValueCell'

type Level = 'organization' | 'ward' | 'stake'
type ValueRow = Tables<'indicator_values'>
const VISIBLE_PERIODS = 6

export default function DataEntryPage() {
  const { isAdmin, canEdit, profile } = useAuth()
  const { data: settings } = useSettings()
  const { data: wards } = useWards()
  const { data: organizations } = useOrganizations()
  const { data: indicators } = useIndicators()
  const { data: indOrgTypes } = useIndicatorOrganizationTypes()
  const { data: categories } = useCategories()
  const weekStart = settings?.week_start ?? 0

  const availableLevels: Level[] = useMemo(() => {
    if (isAdmin) return ['organization', 'ward', 'stake']
    if (profile?.role === 'org_editor') return ['organization']
    return ['organization', 'ward']
  }, [isAdmin, profile?.role])

  const [level, setLevel] = useState<Level>('organization')
  const [selectedWardId, setWardId] = useState('')
  const [selectedOrgId, setOrgId] = useState('')
  const [frequency, setFrequency] = useState<Frequency>('weekly')
  /** Desplazamiento en periodos respecto del periodo actual (0 = incluye el actual) */
  const [offset, setOffset] = useState(0)
  const [today] = useState(() => new Date())

  // Selección derivada: si no hay selección válida, se usa la primera disponible
  const activeWards = (wards ?? []).filter((w) => w.active)
  const wardId = activeWards.some((w) => w.id === selectedWardId)
    ? selectedWardId
    : (activeWards[0]?.id ?? '')
  const wardOrgs = (organizations ?? []).filter((o) => o.active && o.ward_id === wardId)
  const orgId = wardOrgs.some((o) => o.id === selectedOrgId)
    ? selectedOrgId
    : (wardOrgs[0]?.id ?? '')

  const currentPeriod = periodStart(today, frequency, weekStart)
  const anchor = addPeriods(currentPeriod, frequency, offset)

  const selectedOrg = organizations?.find((o) => o.id === orgId)
  // Unidad seleccionada (estaca = ambos null). Objeto simple: se usa en la queryKey.
  const unit: { ward_id: string | null; organization_id: string | null } | null =
    level === 'stake'
      ? { ward_id: null, organization_id: null }
      : level === 'ward'
        ? wardId
          ? { ward_id: wardId, organization_id: null }
          : null
        : selectedOrg
          ? { ward_id: selectedOrg.ward_id, organization_id: selectedOrg.id }
          : null

  // Indicadores aplicables a la unidad y frecuencia
  const applicable: Indicator[] = useMemo(() => {
    return (indicators ?? []).filter((i) => {
      if (!i.active || i.capture_level !== level || i.frequency !== frequency) return false
      if (level !== 'organization' || !selectedOrg) return true
      const types = (indOrgTypes ?? []).filter((t) => t.indicator_id === i.id)
      return (
        types.length === 0 ||
        types.some((t) => t.organization_type_id === selectedOrg.organization_type_id)
      )
    })
  }, [indicators, indOrgTypes, level, frequency, selectedOrg])

  const periods = useMemo(
    () =>
      Array.from({ length: VISIBLE_PERIODS }, (_, i) =>
        addPeriods(anchor, frequency, i - VISIBLE_PERIODS + 1),
      ),
    [anchor, frequency],
  )

  const valuesKey = ['data-entry', 'values', unit, frequency, periods[0], periods.at(-1)]
  const valuesQuery = useQuery({
    queryKey: valuesKey,
    enabled: !!unit && applicable.length > 0,
    queryFn: async () => {
      let q = supabase
        .from('indicator_values')
        .select('*')
        .in(
          'indicator_id',
          applicable.map((i) => i.id),
        )
        .gte('period_start', periods[0]!)
        .lte('period_start', periods.at(-1)!)
      q = unit!.organization_id
        ? q.eq('organization_id', unit!.organization_id)
        : q.is('organization_id', null)
      q = unit!.ward_id ? q.eq('ward_id', unit!.ward_id) : q.is('ward_id', null)
      return unwrap(await q)
    },
  })

  const valueMap = useMemo(
    () => new Map((valuesQuery.data ?? []).map((v) => [`${v.indicator_id}|${v.period_start}`, v])),
    [valuesQuery.data],
  )

  const queryClient = useQueryClient()
  const [cellStatus, setCellStatus] = useState<Record<string, CellStatus>>({})
  const [lastError, setLastError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: async (input: {
      indicator: Indicator
      period: string
      existing?: ValueRow
      value: number | boolean | null
      notes?: string | null
    }) => {
      const { indicator, period, existing, value } = input
      if (value === null) {
        if (existing)
          unwrap(
            await supabase.from('indicator_values').delete().eq('id', existing.id).select('id'),
          )
        return
      }
      const payload = {
        value_numeric: typeof value === 'number' ? value : null,
        value_boolean: typeof value === 'boolean' ? value : null,
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      }
      if (existing) {
        const updated = unwrap(
          await supabase
            .from('indicator_values')
            .update(payload)
            .eq('id', existing.id)
            .select('id'),
        )
        if (updated.length === 0) throw { code: '42501' }
      } else {
        unwrap(
          await supabase.from('indicator_values').insert({
            indicator_id: indicator.id,
            ward_id: unit!.ward_id,
            organization_id: unit!.organization_id,
            period_start: period,
            ...payload,
          }),
        )
      }
    },
    onMutate: ({ indicator, period }) =>
      setCellStatus((s) => ({ ...s, [`${indicator.id}|${period}`]: 'saving' })),
    onSuccess: (_d, { indicator, period }) => {
      setCellStatus((s) => ({ ...s, [`${indicator.id}|${period}`]: 'saved' }))
      setLastError(null)
      void queryClient.invalidateQueries({ queryKey: valuesKey })
      void queryClient.invalidateQueries({ queryKey: ['reports'] })
    },
    onError: (e, { indicator, period }) => {
      setCellStatus((s) => ({ ...s, [`${indicator.id}|${period}`]: 'error' }))
      setLastError(errorMessage(e))
    },
  })

  const categoryName = new Map((categories ?? []).map((c) => [c.id, c.name]))
  const readOnly = !canEdit

  return (
    <>
      <PageHeader
        title="Ingreso de datos"
        description="Selecciona la unidad y la frecuencia. Los cambios se guardan automáticamente al salir de cada celda."
      />

      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Nivel" htmlFor="level">
            <Select id="level" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
              {availableLevels.map((l) => (
                <option key={l} value={l}>
                  {CAPTURE_LEVEL_LABELS[l]}
                </option>
              ))}
            </Select>
          </Field>
          {level !== 'stake' && (
            <Field label="Barrio" htmlFor="ward">
              <Select id="ward" value={wardId} onChange={(e) => setWardId(e.target.value)}>
                {activeWards.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {level === 'organization' && (
            <Field label="Organización / clase" htmlFor="org">
              <Select id="org" value={orgId} onChange={(e) => setOrgId(e.target.value)}>
                {wardOrgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Frecuencia" htmlFor="freq">
            <Select
              id="freq"
              value={frequency}
              onChange={(e) => {
                setFrequency(e.target.value as Frequency)
                setOffset(0)
              }}
            >
              {FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {FREQUENCY_LABELS[f]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      {readOnly && (
        <div className="mb-4">
          <Alert variant="info">Tu perfil es de solo lectura.</Alert>
        </div>
      )}
      {lastError && (
        <div className="mb-4">
          <Alert>{lastError}</Alert>
        </div>
      )}

      <Card
        title={`${periodLabel(periods[0]!, frequency)} — ${periodLabel(periods.at(-1)!, frequency)}`}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOffset(offset - VISIBLE_PERIODS)}
            >
              ← Anteriores
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOffset(0)}
              disabled={offset === 0}
            >
              Actual
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOffset(Math.min(0, offset + VISIBLE_PERIODS))}
              disabled={offset >= 0}
            >
              Siguientes →
            </Button>
          </>
        }
      >
        {!unit ? (
          <EmptyState title="No tienes unidades asignadas para este nivel" />
        ) : applicable.length === 0 ? (
          <EmptyState title="No hay indicadores para esta combinación">
            Prueba con otra frecuencia o nivel.
          </EmptyState>
        ) : valuesQuery.isPending ? (
          <Loading />
        ) : valuesQuery.error ? (
          <Alert>{errorMessage(valuesQuery.error)}</Alert>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th className="min-w-56">Indicador</Th>
                {periods.map((p) => (
                  <Th key={p} className="min-w-28 text-center">
                    <span title={`${p} a ${periodEnd(p, frequency)}`}>
                      {periodLabel(p, frequency)}
                    </span>
                    {p === currentPeriod && (
                      <span className="ml-1">
                        <Badge tone="blue">actual</Badge>
                      </span>
                    )}
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applicable.map((ind) => (
                <tr key={ind.id}>
                  <Td>
                    <p className="font-medium text-slate-800">{ind.name}</p>
                    <p className="text-xs text-slate-500">
                      {[ind.category_id && categoryName.get(ind.category_id), ind.unit]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </Td>
                  {periods.map((p) => {
                    const key = `${ind.id}|${p}`
                    const existing = valueMap.get(key)
                    return (
                      <Td key={p} className="text-center">
                        <ValueCell
                          key={`${key}|${existing?.updated_at ?? ''}`}
                          indicator={ind}
                          existing={existing}
                          disabled={readOnly || p > currentPeriod}
                          status={cellStatus[key]}
                          label={`${ind.name}, ${periodLabel(p, frequency)}`}
                          onSave={(value, notes) =>
                            save.mutate({ indicator: ind, period: p, existing, value, notes })
                          }
                        />
                      </Td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  )
}

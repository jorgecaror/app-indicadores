import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Loading,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
} from '@/components/ui'
import { errorMessage, unwrap } from '@/lib/errors'
import {
  FREQUENCIES,
  FREQUENCY_LABELS,
  frequencyRank,
  periodLabel,
  periodStart,
  type Frequency,
} from '@/lib/periods'
import { supabase } from '@/lib/supabase'
import { useIndicators, useOrganizations, useSettings, useWards } from '../../catalog/hooks'
import { useTableMutations } from '../shared'

const targetsKey = ['admin', 'targets']

export default function TargetsPage() {
  const indicators = useIndicators()
  const wards = useWards()
  const organizations = useOrganizations()
  const { data: settings } = useSettings()
  const [indicatorId, setIndicatorId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState({
    unit: 'stake',
    frequency: 'monthly' as Frequency,
    date: '',
    value: '',
  })
  const { save, remove } = useTableMutations('indicator_targets', [targetsKey, ['reports']])

  const indicator = indicators.data?.find((i) => i.id === (indicatorId || indicators.data?.[0]?.id))
  const targets = useQuery({
    queryKey: [...targetsKey, indicator?.id],
    enabled: !!indicator,
    queryFn: async () =>
      unwrap(
        await supabase
          .from('indicator_targets')
          .select('*')
          .eq('indicator_id', indicator!.id)
          .order('period_start', { ascending: false }),
      ),
  })

  const wardName = new Map((wards.data ?? []).map((w) => [w.id, w.name]))
  const orgName = new Map(
    (organizations.data ?? []).map((o) => [o.id, `${wardName.get(o.ward_id)} · ${o.name}`]),
  )
  const unitLabel = (w: string | null, o: string | null) =>
    o ? orgName.get(o) : w ? wardName.get(w) : 'Estaca'

  // Unidades válidas según el nivel del indicador
  const unitOptions: { value: string; label: string }[] = [
    { value: 'stake', label: 'Total estaca' },
  ]
  if (indicator && indicator.capture_level !== 'stake') {
    for (const w of wards.data ?? []) unitOptions.push({ value: `w:${w.id}`, label: w.name })
  }
  if (indicator?.capture_level === 'organization') {
    for (const o of organizations.data ?? [])
      unitOptions.push({ value: `o:${o.id}`, label: orgName.get(o.id) ?? o.name })
  }

  const add = async () => {
    if (!indicator) return
    setError(null)
    const value = Number(draft.value.replace(',', '.'))
    if (!draft.date || Number.isNaN(value)) {
      setError('Indica periodo y valor numérico.')
      return
    }
    const [kind, id] = draft.unit.split(':')
    try {
      await save.mutateAsync({
        values: {
          indicator_id: indicator.id,
          ward_id:
            kind === 'w'
              ? id
              : kind === 'o'
                ? organizations.data!.find((o) => o.id === id)!.ward_id
                : null,
          organization_id: kind === 'o' ? id : null,
          frequency: draft.frequency,
          period_start: periodStart(draft.date, draft.frequency, settings?.week_start ?? 0),
          target_value: value,
        },
      })
      setDraft({ ...draft, value: '' })
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (indicators.isPending) return <Loading />

  return (
    <>
      <PageHeader
        title="Metas"
        description="Metas por indicador, unidad y periodo; se comparan en los gráficos “Real vs. meta”."
      />
      <Card className="mb-6">
        <Field label="Indicador" htmlFor="t-ind" className="max-w-md">
          <Select
            id="t-ind"
            value={indicator?.id ?? ''}
            onChange={(e) => setIndicatorId(e.target.value)}
          >
            {(indicators.data ?? []).map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </Select>
        </Field>
      </Card>

      {indicator && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Agregar / actualizar meta">
            <div className="space-y-4">
              {error && <Alert>{error}</Alert>}
              <Field label="Unidad" htmlFor="t-unit">
                <Select
                  id="t-unit"
                  value={draft.unit}
                  onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
                >
                  {unitOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Frecuencia de la meta" htmlFor="t-freq">
                <Select
                  id="t-freq"
                  value={draft.frequency}
                  onChange={(e) => setDraft({ ...draft, frequency: e.target.value as Frequency })}
                >
                  {FREQUENCIES.filter(
                    (f) => frequencyRank(f) >= frequencyRank(indicator.frequency),
                  ).map((f) => (
                    <option key={f} value={f}>
                      {FREQUENCY_LABELS[f]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Fecha dentro del periodo" htmlFor="t-date">
                <Input
                  id="t-date"
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                />
              </Field>
              <Field label="Valor meta" htmlFor="t-value">
                <Input
                  id="t-value"
                  inputMode="decimal"
                  value={draft.value}
                  onChange={(e) => setDraft({ ...draft, value: e.target.value })}
                />
              </Field>
              <Button onClick={add} loading={save.isPending}>
                Guardar meta
              </Button>
            </div>
          </Card>

          <Card title="Metas registradas" className="lg:col-span-2">
            {targets.isPending ? (
              <Loading />
            ) : !targets.data?.length ? (
              <EmptyState title="Sin metas para este indicador" />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Periodo</Th>
                    <Th>Unidad</Th>
                    <Th className="text-right">Meta</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {targets.data.map((t) => (
                    <tr key={t.id}>
                      <Td>
                        {periodLabel(t.period_start, t.frequency)}{' '}
                        <span className="text-xs text-slate-400">
                          ({FREQUENCY_LABELS[t.frequency]})
                        </span>
                      </Td>
                      <Td>{unitLabel(t.ward_id, t.organization_id)}</Td>
                      <Td className="text-right tabular-nums">
                        {t.target_value.toLocaleString('es-CL')}
                      </Td>
                      <Td className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                          onClick={() =>
                            remove.mutateAsync(t.id).catch((e) => setError(errorMessage(e)))
                          }
                        >
                          Eliminar
                        </Button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </div>
      )}
    </>
  )
}

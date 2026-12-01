import { useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Field,
  Input,
  Loading,
  Modal,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
} from '@/components/ui'
import { errorMessage } from '@/lib/errors'
import type { AppRole } from '../../auth/roles'
import {
  dashboardKeys,
  useCharts,
  useDashboardItems,
  useDashboards,
  type Dashboard,
} from '../../dashboards/hooks'
import { useTableMutations } from '../shared'
import { RolesPicker } from './RolesPicker'
import { normalizeRoles } from '../../auth/roles'

const SPANS = [
  { value: 4, label: '1/3 de ancho' },
  { value: 6, label: '1/2 de ancho' },
  { value: 8, label: '2/3 de ancho' },
  { value: 12, label: 'Ancho completo' },
]

interface Draft {
  id?: string
  name: string
  description: string
  is_default: boolean
  visible_to_roles: AppRole[]
}

export default function DashboardsAdminPage() {
  const dashboards = useDashboards()
  const charts = useCharts()
  const [selectedId, setSelectedId] = useState<string>()
  const selected = dashboards.data?.find((d) => d.id === selectedId) ?? dashboards.data?.[0]
  const items = useDashboardItems(selected?.id)
  const dashM = useTableMutations('dashboards', [dashboardKeys.dashboards])
  const itemM = useTableMutations('dashboard_items', [dashboardKeys.items(selected?.id ?? '')])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [newChart, setNewChart] = useState('')
  const [error, setError] = useState<string | null>(null)
  const chartName = new Map((charts.data ?? []).map((c) => [c.id, c.name]))

  const guard = (p: Promise<unknown>) => p.catch((e) => setError(errorMessage(e)))

  const openDraft = (d?: Dashboard) =>
    setDraft(
      d
        ? {
            id: d.id,
            name: d.name,
            description: d.description ?? '',
            is_default: d.is_default,
            visible_to_roles: d.visible_to_roles,
          }
        : {
            name: '',
            description: '',
            is_default: !dashboards.data?.length,
            visible_to_roles: ['super_admin', 'admin'],
          },
    )

  const saveDraft = async () => {
    if (!draft) return
    setError(null)
    try {
      // Solo un tablero predeterminado
      if (draft.is_default) {
        const current = dashboards.data?.find((d) => d.is_default && d.id !== draft.id)
        if (current)
          await dashM.save.mutateAsync({
            id: current.id,
            values: { name: current.name, is_default: false },
          })
      }
      const id = await dashM.save.mutateAsync({
        id: draft.id,
        values: {
          name: draft.name.trim(),
          description: draft.description || null,
          is_default: draft.is_default,
          visible_to_roles: normalizeRoles(draft.visible_to_roles),
        },
      })
      setSelectedId(id)
      setDraft(null)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const sorted = [...(items.data ?? [])].sort((a, b) => a.position - b.position)
  const move = async (index: number, delta: number) => {
    const a = sorted[index]
    const b = sorted[index + delta]
    if (!a || !b) return
    await guard(
      Promise.all([
        itemM.save.mutateAsync({
          id: a.id,
          values: { dashboard_id: a.dashboard_id, chart_id: a.chart_id, position: b.position },
        }),
        itemM.save.mutateAsync({
          id: b.id,
          values: { dashboard_id: b.dashboard_id, chart_id: b.chart_id, position: a.position },
        }),
      ]),
    )
  }

  if (dashboards.isPending) return <Loading />

  return (
    <>
      <PageHeader
        title="Tableros"
        description="Agrupa gráficos en tableros visibles en la página de inicio según el perfil."
        actions={<Button onClick={() => openDraft()}>Nuevo tablero</Button>}
      />
      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      {!dashboards.data?.length ? (
        <EmptyState title="No hay tableros" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Tableros">
            <ul className="space-y-1">
              {dashboards.data.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(d.id)}
                    className={`w-full rounded-md px-3 py-2 text-left text-sm ${d.id === selected?.id ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-100'}`}
                  >
                    {d.name} {d.is_default && <Badge tone="blue">Inicio</Badge>}
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          {selected && (
            <Card
              className="lg:col-span-2"
              title={selected.name}
              actions={
                <>
                  <Button variant="secondary" size="sm" onClick={() => openDraft(selected)}>
                    Editar
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      confirm(`¿Eliminar el tablero "${selected.name}"?`) &&
                      guard(
                        dashM.remove.mutateAsync(selected.id).then(() => setSelectedId(undefined)),
                      )
                    }
                  >
                    Eliminar
                  </Button>
                </>
              }
            >
              <div className="mb-4 flex flex-wrap gap-2">
                <Select
                  aria-label="Gráfico a agregar"
                  value={newChart}
                  onChange={(e) => setNewChart(e.target.value)}
                  className="max-w-sm"
                >
                  <option value="">Agregar gráfico…</option>
                  {(charts.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Button
                  disabled={!newChart}
                  onClick={() =>
                    guard(
                      itemM.save
                        .mutateAsync({
                          values: {
                            dashboard_id: selected.id,
                            chart_id: newChart,
                            position: (sorted.at(-1)?.position ?? 0) + 1,
                            col_span: 6,
                          },
                        })
                        .then(() => setNewChart('')),
                    )
                  }
                >
                  Agregar
                </Button>
              </div>
              {items.isPending ? (
                <Loading />
              ) : !sorted.length ? (
                <EmptyState title="Este tablero no tiene gráficos" />
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <Th>Gráfico</Th>
                      <Th>Tamaño</Th>
                      <Th />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sorted.map((item, i) => (
                      <tr key={item.id}>
                        <Td className="font-medium">{chartName.get(item.chart_id) ?? '—'}</Td>
                        <Td>
                          <Select
                            aria-label="Tamaño"
                            value={item.col_span}
                            className="w-40"
                            onChange={(e) =>
                              guard(
                                itemM.save.mutateAsync({
                                  id: item.id,
                                  values: {
                                    dashboard_id: item.dashboard_id,
                                    chart_id: item.chart_id,
                                    col_span: Number(e.target.value),
                                  },
                                }),
                              )
                            }
                          >
                            {SPANS.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </Select>
                        </Td>
                        <Td className="text-right whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={i === 0}
                            onClick={() => move(i, -1)}
                            aria-label="Subir"
                          >
                            ↑
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={i === sorted.length - 1}
                            onClick={() => move(i, 1)}
                            aria-label="Bajar"
                          >
                            ↓
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600"
                            onClick={() => guard(itemM.remove.mutateAsync(item.id))}
                          >
                            Quitar
                          </Button>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          )}
        </div>
      )}

      <Modal
        open={!!draft}
        title={draft?.id ? 'Editar tablero' : 'Nuevo tablero'}
        onClose={() => setDraft(null)}
        footer={
          <Button onClick={saveDraft} disabled={!draft?.name.trim()}>
            Guardar
          </Button>
        }
      >
        {draft && (
          <div className="space-y-4">
            <Field label="Nombre" htmlFor="d-name">
              <Input
                id="d-name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </Field>
            <Field label="Descripción" htmlFor="d-desc">
              <Input
                id="d-desc"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </Field>
            <RolesPicker
              value={draft.visible_to_roles}
              onChange={(v) => setDraft({ ...draft, visible_to_roles: v })}
            />
            <Checkbox
              label="Tablero predeterminado de inicio"
              checked={draft.is_default}
              onChange={(e) => setDraft({ ...draft, is_default: e.target.checked })}
            />
          </div>
        )}
      </Modal>
    </>
  )
}

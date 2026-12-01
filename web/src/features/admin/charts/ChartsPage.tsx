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
import type { Json } from '@/types/database'
import type { AppRole } from '../../auth/roles'
import { ROLE_LABELS } from '../../auth/roles'
import { dashboardKeys, useCharts, type ChartDefinition } from '../../dashboards/hooks'
import { ReportFiltersForm } from '../../reports/ReportFiltersForm'
import { ReportView } from '../../reports/ReportView'
import { CHART_TYPE_LABELS, type ChartConfig, type ChartType } from '../../reports/types'
import { useTableMutations } from '../shared'
import { RolesPicker } from './RolesPicker'
import { normalizeRoles } from '../../auth/roles'

interface Draft {
  id?: string
  name: string
  description: string
  chart_type: ChartType
  config: ChartConfig
  visible_to_roles: AppRole[]
}

const NEW_DRAFT: Draft = {
  name: '',
  description: '',
  chart_type: 'bar',
  config: { filters: { group_by: 'ward', relative_range: 'last_6_months', frequency: 'monthly' } },
  visible_to_roles: ['super_admin', 'admin'],
}

export default function ChartsPage() {
  const charts = useCharts()
  const { save, remove } = useTableMutations('chart_definitions', [dashboardKeys.charts])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState<string | null>(null)

  const open = (c?: ChartDefinition) => {
    setError(null)
    setDraft(
      c
        ? {
            id: c.id,
            name: c.name,
            description: c.description ?? '',
            chart_type: c.chart_type,
            config: c.config,
            visible_to_roles: c.visible_to_roles,
          }
        : structuredClone(NEW_DRAFT),
    )
  }

  const submit = async () => {
    if (!draft) return
    try {
      await save.mutateAsync({
        id: draft.id,
        values: {
          name: draft.name.trim(),
          description: draft.description || null,
          chart_type: draft.chart_type,
          config: draft.config as unknown as { [key: string]: Json },
          visible_to_roles: normalizeRoles(draft.visible_to_roles),
        },
      })
      setDraft(null)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <>
      <PageHeader
        title="Gráficos"
        description="Crea gráficos parametrizados y reutilízalos en los tableros."
        actions={<Button onClick={() => open()}>Nuevo gráfico</Button>}
      />
      {error && !draft && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}
      <Card>
        {charts.isPending ? (
          <Loading />
        ) : !charts.data?.length ? (
          <EmptyState title="Aún no hay gráficos" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Nombre</Th>
                <Th>Tipo</Th>
                <Th>Visible para</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {charts.data.map((c) => (
                <tr key={c.id}>
                  <Td>
                    <p className="font-medium">{c.name}</p>
                    {c.description && <p className="text-xs text-slate-500">{c.description}</p>}
                  </Td>
                  <Td>{CHART_TYPE_LABELS[c.chart_type]}</Td>
                  <Td className="space-x-1">
                    {c.visible_to_roles
                      .filter((r) => r !== 'super_admin' && r !== 'admin')
                      .map((r) => (
                        <Badge key={r}>{ROLE_LABELS[r]}</Badge>
                      ))}
                  </Td>
                  <Td className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="sm" onClick={() => open(c)}>
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600"
                      onClick={() =>
                        confirm(`¿Eliminar "${c.name}"? Se quitará de los tableros.`) &&
                        remove.mutateAsync(c.id).catch((e) => setError(errorMessage(e)))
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

      <Modal
        open={!!draft}
        size="lg"
        title={draft?.id ? 'Editar gráfico' : 'Nuevo gráfico'}
        onClose={() => setDraft(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDraft(null)}>
              Cancelar
            </Button>
            <Button onClick={submit} loading={save.isPending} disabled={!draft?.name.trim()}>
              Guardar
            </Button>
          </>
        }
      >
        {draft && (
          <div className="space-y-5">
            {error && <Alert>{error}</Alert>}
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Nombre" htmlFor="ch-name" className="sm:col-span-2">
                <Input
                  id="ch-name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </Field>
              <Field label="Tipo" htmlFor="ch-type">
                <Select
                  id="ch-type"
                  value={draft.chart_type}
                  onChange={(e) => setDraft({ ...draft, chart_type: e.target.value as ChartType })}
                >
                  {Object.entries(CHART_TYPE_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Descripción" htmlFor="ch-desc">
              <Input
                id="ch-desc"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </Field>
            <RolesPicker
              value={draft.visible_to_roles}
              onChange={(v) => setDraft({ ...draft, visible_to_roles: v })}
            />
            <Checkbox
              label="Mostrar valores sobre las marcas"
              checked={!!draft.config.options?.show_labels}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  config: {
                    ...draft.config,
                    options: { ...draft.config.options, show_labels: e.target.checked },
                  },
                })
              }
            />
            <div className="rounded-md border border-slate-200 p-4">
              <p className="mb-3 text-sm font-semibold">Datos</p>
              <ReportFiltersForm
                value={draft.config.filters}
                onChange={(filters) => setDraft({ ...draft, config: { ...draft.config, filters } })}
              />
            </div>
            <div className="rounded-md border border-slate-200 p-4">
              <p className="mb-3 text-sm font-semibold">Vista previa</p>
              <ReportView
                filters={draft.config.filters}
                chartType={draft.chart_type}
                title={draft.name || 'Vista previa'}
                showExport={false}
                showTable={false}
                showLabels={draft.config.options?.show_labels}
                height={280}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

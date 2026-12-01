import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Card, EmptyState, Loading, PageHeader, Select } from '@/components/ui'
import { errorMessage } from '@/lib/errors'
import { useAuth } from '../auth/useAuth'
import { ReportView } from '../reports/ReportView'
import { useCharts, useDashboardItems, useDashboards } from './hooks'

// Clases estáticas para que Tailwind las detecte
const COL_SPAN: Record<number, string> = {
  3: 'lg:col-span-3',
  4: 'lg:col-span-4',
  6: 'lg:col-span-6',
  8: 'lg:col-span-8',
  9: 'lg:col-span-9',
  12: 'lg:col-span-12',
}

export default function HomePage() {
  const { profile, isAdmin } = useAuth()
  const dashboards = useDashboards()
  const charts = useCharts()
  const [selected, setSelected] = useState<string>()
  const current = dashboards.data?.find((d) => d.id === selected) ?? dashboards.data?.[0]
  const items = useDashboardItems(current?.id)
  const chartById = new Map((charts.data ?? []).map((c) => [c.id, c]))

  return (
    <>
      <PageHeader
        title={`Hola${profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}`}
        description={current?.description ?? 'Resumen de indicadores'}
        actions={
          (dashboards.data?.length ?? 0) > 1 && (
            <Select
              aria-label="Tablero"
              value={current?.id}
              onChange={(e) => setSelected(e.target.value)}
              className="w-56"
            >
              {dashboards.data!.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          )
        }
      />

      {dashboards.isPending || charts.isPending ? (
        <Loading />
      ) : dashboards.error ? (
        <Alert>{errorMessage(dashboards.error)}</Alert>
      ) : !current ? (
        <EmptyState title="No hay tableros disponibles">
          {isAdmin ? (
            <Link to="/admin/tableros" className="text-brand-600 hover:underline">
              Crear un tablero
            </Link>
          ) : (
            <>
              Puedes revisar los datos en{' '}
              <Link to="/informes" className="text-brand-600 hover:underline">
                Informes
              </Link>
              .
            </>
          )}
        </EmptyState>
      ) : items.isPending ? (
        <Loading />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {(items.data ?? []).map((item) => {
            const chart = chartById.get(item.chart_id)
            if (!chart) return null // no visible para este rol
            return (
              <Card
                key={item.id}
                title={chart.name}
                className={`col-span-12 ${COL_SPAN[item.col_span] ?? 'lg:col-span-6'}`}
              >
                {chart.description && (
                  <p className="-mt-1 mb-2 text-xs text-slate-500">{chart.description}</p>
                )}
                <ReportView
                  filters={chart.config.filters}
                  chartType={chart.chart_type}
                  title={chart.name}
                  showTable={false}
                  showExport={false}
                  showLabels={chart.config.options?.show_labels}
                  height={300}
                />
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}

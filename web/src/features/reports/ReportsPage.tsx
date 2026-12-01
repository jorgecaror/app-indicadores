import { useState } from 'react'
import { Card, Field, PageHeader, Select } from '@/components/ui'
import { ReportFiltersForm } from './ReportFiltersForm'
import { ReportView } from './ReportView'
import { CHART_TYPE_LABELS, type ChartType, type ReportFilters } from './types'

const DEFAULT_FILTERS: ReportFilters = {
  group_by: 'ward',
  relative_range: 'last_6_months',
  frequency: 'monthly',
}

export default function ReportsPage() {
  const [filters, setFilters] = useState<ReportFilters>(DEFAULT_FILTERS)
  const [chartType, setChartType] = useState<ChartType>('bar')

  return (
    <>
      <PageHeader
        title="Informes"
        description="Filtra, grafica y exporta los indicadores. Solo verás las unidades a las que tienes acceso."
      />
      <div className="space-y-6">
        <Card title="Filtros">
          <ReportFiltersForm value={filters} onChange={setFilters} />
        </Card>
        <Card
          title="Resultado"
          actions={
            <Field
              label="Tipo de gráfico"
              htmlFor="chart-type"
              className="flex items-center gap-2 space-y-0 whitespace-nowrap"
            >
              <Select
                id="chart-type"
                value={chartType}
                onChange={(e) => setChartType(e.target.value as ChartType)}
                className="w-44"
              >
                {Object.entries(CHART_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          }
        >
          <ReportView filters={filters} chartType={chartType} title="Informe de indicadores" />
        </Card>
      </div>
    </>
  )
}

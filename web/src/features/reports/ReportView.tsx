import { useMemo, useState } from 'react'
import { Alert, Button, EmptyState, Loading, Table, Td, Th } from '@/components/ui'
import { errorMessage } from '@/lib/errors'
import { defineSheet, exportToExcel } from '@/lib/excel'
import { FREQUENCY_LABELS, periodLabel } from '@/lib/periods'
import { useAuth } from '../auth/useAuth'
import { useSettings } from '../catalog/hooks'
import { buildChartOption } from './chartOptions'
import { EChart } from './EChart'
import { fetchDetail, useIndicatorSeries, useLabelContext } from './hooks'
import { describeFilters } from './describeFilters'
import { achievement, buildChartData, formatValue, unitLabel } from './series'
import type { ChartType, ReportFilters, SeriesRow } from './types'

/** Gráfico + tabla + exportación para un conjunto de filtros. */
export function ReportView({
  filters,
  chartType,
  title,
  showTable = true,
  showExport = true,
  showLabels = false,
  height,
}: {
  filters: ReportFilters
  chartType: ChartType
  title: string
  showTable?: boolean
  showExport?: boolean
  showLabels?: boolean
  height?: number
}) {
  const { profile } = useAuth()
  const { data: settings } = useSettings()
  const { ctx, colorIndex, ready } = useLabelContext()
  const { data: rows, isPending, error } = useIndicatorSeries(filters, ready)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const chartData = useMemo(() => (rows ? buildChartData(rows, ctx) : null), [rows, ctx])

  // Un gráfico por indicador (small multiples): nunca se mezclan unidades distintas en un eje.
  const charts = useMemo(() => {
    if (!rows || chartType === 'table') return []
    const byIndicator = new Map<string, SeriesRow[]>()
    for (const r of rows)
      byIndicator.set(r.indicator_id, [...(byIndicator.get(r.indicator_id) ?? []), r])
    const order = [...ctx.indicators.keys()]
    return [...byIndicator.entries()]
      .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
      .map(([indicatorId, group]) => {
        const indicator = ctx.indicators.get(indicatorId)
        return {
          indicatorId,
          name: indicator?.name ?? 'Indicador',
          option: buildChartOption(buildChartData(group, ctx), {
            type: chartType,
            unit: indicator?.value_type === 'boolean' ? null : indicator?.unit,
            decimals: indicator?.decimals ?? 1,
            showLabels,
            colorIndex,
          }),
        }
      })
  }, [rows, ctx, chartType, showLabels, colorIndex])

  const names = {
    indicators: new Map([...ctx.indicators].map(([id, i]) => [id, i.name])),
    wards: new Map([...ctx.wards].map(([id, w]) => [id, w.name])),
    organizations: new Map([...ctx.organizations].map(([id, o]) => [id, o.name])),
  }

  const exportSeries = async (withDetail: boolean) => {
    if (!rows) return
    setExporting(true)
    setExportError(null)
    try {
      const sheets = [
        defineSheet<SeriesRow>({
          name: 'Datos',
          rows,
          columns: [
            {
              header: 'Indicador',
              key: 'ind',
              width: 32,
              value: (r) => ctx.indicators.get(r.indicator_id)?.name ?? '',
            },
            { header: 'Frecuencia', key: 'freq', value: (r) => FREQUENCY_LABELS[r.frequency] },
            {
              header: 'Periodo',
              key: 'period',
              value: (r) => periodLabel(r.period_start, r.frequency),
            },
            { header: 'Desde', key: 'from', value: (r) => r.period_start },
            { header: 'Hasta', key: 'to', value: (r) => r.period_end },
            { header: 'Unidad', key: 'unit', width: 32, value: (r) => unitLabel(r, ctx) },
            {
              header: 'Valor',
              key: 'value',
              value: (r) => (r.value === null ? null : Number(r.value)),
              numFmt: '#,##0.##',
            },
            { header: 'N° registros', key: 'count', value: (r) => r.value_count },
            {
              header: 'Meta',
              key: 'target',
              value: (r) => (r.target === null ? null : Number(r.target)),
            },
            { header: '% cumplimiento', key: 'pct', value: (r) => achievement(r.value, r.target) },
          ],
        }),
      ]
      if (withDetail) {
        let detail = await fetchDetail(filters, settings?.week_start ?? 0)
        if (filters.organization_type_ids?.length) {
          const orgs = ctx.organizations as Map<
            string,
            { name: string; organization_type_id?: string }
          >
          detail = detail.filter(
            (d) =>
              d.organization_id &&
              filters.organization_type_ids!.includes(
                orgs.get(d.organization_id)?.organization_type_id ?? '',
              ),
          )
        }
        sheets.push(
          defineSheet({
            name: 'Detalle',
            rows: detail,
            columns: [
              {
                header: 'Indicador',
                key: 'ind',
                width: 32,
                value: (r) => ctx.indicators.get(r.indicator_id)?.name ?? '',
              },
              { header: 'Inicio periodo', key: 'p', value: (r) => r.period_start },
              { header: 'Unidad', key: 'u', width: 32, value: (r) => unitLabel(r, ctx) },
              {
                header: 'Valor',
                key: 'v',
                value: (r) =>
                  r.value_numeric ??
                  (r.value_boolean === null ? null : r.value_boolean ? 'Sí' : 'No'),
              },
              { header: 'Notas', key: 'n', width: 40, value: (r) => r.notes },
              {
                header: 'Actualizado',
                key: 'a',
                width: 22,
                value: (r) => new Date(r.updated_at).toLocaleString('es-CL'),
              },
            ],
          }),
        )
      }
      await exportToExcel(sheets, {
        fileName: `${title.replace(/[^\w\- áéíóúñÁÉÍÓÚÑ]/g, '')}-${new Date().toISOString().slice(0, 10)}`,
        filters: [['Informe', title], ...describeFilters(filters, names)],
        generatedBy: profile?.email,
      })
    } catch (e) {
      setExportError(errorMessage(e))
    } finally {
      setExporting(false)
    }
  }

  if (!ready || isPending) return <Loading />
  if (error) return <Alert>{errorMessage(error)}</Alert>
  if (!rows?.length || !chartData) {
    return (
      <EmptyState title="Sin datos para los filtros seleccionados">
        Ajusta los filtros o el rango de fechas.
      </EmptyState>
    )
  }

  return (
    <div className="space-y-4">
      {showExport && (
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={exporting}
            onClick={() => exportSeries(false)}
          >
            Exportar Excel
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={exporting}
            onClick={() => exportSeries(true)}
          >
            Exportar Excel con detalle
          </Button>
        </div>
      )}
      {exportError && <Alert>{exportError}</Alert>}

      {charts.length === 1 && (
        <EChart option={charts[0]!.option} height={height} ariaLabel={`Gráfico: ${title}`} />
      )}
      {charts.length > 1 && (
        <div className="grid gap-6 xl:grid-cols-2">
          {charts.map((c) => (
            <figure key={c.indicatorId}>
              <figcaption className="text-sm font-medium text-slate-700">{c.name}</figcaption>
              <EChart option={c.option} height={height ?? 300} ariaLabel={`Gráfico: ${c.name}`} />
            </figure>
          ))}
        </div>
      )}

      {(showTable || chartType === 'table') && (
        <details open={chartType === 'table'} className="group">
          {chartType !== 'table' && (
            <summary className="text-brand-600 cursor-pointer text-sm select-none">
              Ver tabla de datos
            </summary>
          )}
          <Table className="mt-2 max-h-[480px] overflow-y-auto">
            <thead>
              <tr>
                <Th>Serie</Th>
                {chartData.periodLabels.map((l) => (
                  <Th key={l} className="text-right whitespace-nowrap">
                    {l}
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {chartData.series.map((s) => {
                const dec = ctx.indicators.get(s.indicatorId)?.decimals ?? 1
                return (
                  <tr key={s.key}>
                    <Td className="font-medium whitespace-nowrap">{s.name}</Td>
                    {s.values.map((v, i) => (
                      <Td key={i} className="text-right tabular-nums">
                        {formatValue(v, Math.max(dec, 1))}
                        {s.targets[i] !== null && (
                          <span className="block text-xs text-slate-400">
                            meta {formatValue(s.targets[i]!, dec)}
                          </span>
                        )}
                      </Td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </details>
      )}
    </div>
  )
}

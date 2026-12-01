// Traduce ChartData + tipo de gráfico a opciones de ECharts (función pura, ADR-0006).
// Reglas: un solo eje Y, colores categóricos en orden fijo y asociados a la entidad,
// marcas delgadas, tooltip siempre, leyenda con ≥ 2 series.
import type { ChartData } from './series'
import type { ChartType } from './types'

/** Paleta categórica validada (light). El orden es fijo; nunca se genera un 9º tono. */
export const CATEGORICAL = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
]
export const SEQUENTIAL = [
  '#cce3fd',
  '#9dc8f7',
  '#6aabf1',
  '#338ced',
  '#2370cd',
  '#1757ac',
  '#0e3d7e',
]
const INK = {
  primary: '#191919',
  secondary: '#666666',
  grid: '#e7e7e7',
  axis: '#c2c2c2',
  surface: '#ffffff',
}

/** Color estable por entidad: índice en el catálogo (no en la lista filtrada). */
export function colorFor(colorIndex: number): string {
  return CATEGORICAL[((colorIndex % CATEGORICAL.length) + CATEGORICAL.length) % CATEGORICAL.length]!
}

export interface BuildOptions {
  type: Exclude<ChartType, 'table'>
  title?: string
  unit?: string | null
  decimals?: number
  showLabels?: boolean
  /** key de serie → índice estable de color */
  colorIndex: (seriesKey: string) => number
}

type Option = Record<string, unknown>

export function buildChartOption(data: ChartData, opts: BuildOptions): Option {
  const decimals = opts.decimals ?? 0
  const fmt = (v: unknown) =>
    typeof v === 'number'
      ? v.toLocaleString('es-CL', { maximumFractionDigits: Math.max(decimals, 1) })
      : '—'
  const multi = data.series.length > 1
  const base: Option = {
    color: data.series.map((s) => colorFor(opts.colorIndex(s.key))),
    textStyle: { fontFamily: 'Inter, system-ui, sans-serif', color: INK.primary },
    animationDuration: 300,
    toolbox: { right: 8, feature: { saveAsImage: { title: 'Descargar imagen', pixelRatio: 2 } } },
    tooltip: {
      trigger: opts.type === 'pie' || opts.type === 'heatmap' ? 'item' : 'axis',
      valueFormatter: fmt,
      confine: true,
    },
    legend:
      multi || opts.type === 'combo_target'
        ? { type: 'scroll', bottom: 0, textStyle: { color: INK.secondary } }
        : undefined,
    grid: {
      left: 8,
      right: 16,
      top: 40,
      bottom: multi || opts.type === 'combo_target' ? 48 : 16,
      containLabel: true,
    },
  }

  const categoryAxis = {
    type: 'category',
    data: data.periodLabels,
    axisLine: { lineStyle: { color: INK.axis } },
    axisTick: { show: false },
    axisLabel: { color: INK.secondary, hideOverlap: true },
  }
  const valueAxis = {
    type: 'value',
    name: opts.unit ?? undefined,
    nameTextStyle: { color: INK.secondary },
    axisLabel: { color: INK.secondary },
    splitLine: { lineStyle: { color: INK.grid } },
  }
  const label = {
    show: !!opts.showLabels,
    position: 'top',
    color: INK.secondary,
    formatter: (p: { value: unknown }) => fmt(p.value),
  }

  switch (opts.type) {
    case 'bar':
    case 'stacked_bar':
      return {
        ...base,
        xAxis: categoryAxis,
        yAxis: valueAxis,
        series: data.series.map((s) => ({
          name: s.name,
          type: 'bar',
          stack: opts.type === 'stacked_bar' ? 'total' : undefined,
          data: s.values,
          barMaxWidth: 28,
          itemStyle: {
            borderRadius: opts.type === 'stacked_bar' ? 0 : [4, 4, 0, 0],
            borderColor: INK.surface,
            borderWidth: 1,
          },
          label:
            opts.type === 'stacked_bar'
              ? { ...label, position: 'inside', color: '#ffffff' }
              : label,
        })),
      }

    case 'line':
    case 'area':
      return {
        ...base,
        tooltip: { ...(base.tooltip as Option), axisPointer: { type: 'line' } },
        xAxis: { ...categoryAxis, boundaryGap: false },
        yAxis: valueAxis,
        series: data.series.map((s) => ({
          name: s.name,
          type: 'line',
          data: s.values,
          connectNulls: false,
          lineStyle: { width: 2 },
          symbolSize: 8,
          showSymbol: data.periods.length <= 24,
          areaStyle: opts.type === 'area' ? { opacity: 0.12 } : undefined,
          label,
        })),
      }

    case 'combo_target':
      // Real (barras) vs meta (línea discontinua del mismo color): misma escala, un eje.
      return {
        ...base,
        xAxis: categoryAxis,
        yAxis: valueAxis,
        series: data.series.flatMap((s) => {
          const color = colorFor(opts.colorIndex(s.key))
          return [
            {
              name: s.name,
              type: 'bar',
              data: s.values,
              barMaxWidth: 28,
              itemStyle: { color, borderRadius: [4, 4, 0, 0] },
              label,
            },
            {
              name: multi ? `Meta ${s.name}` : 'Meta',
              type: 'line',
              data: s.targets,
              connectNulls: true,
              legendIcon: 'circle',
              symbol: 'circle',
              symbolSize: 8,
              lineStyle: { width: 2, type: 'dashed', color: multi ? color : INK.secondary },
              itemStyle: { color: multi ? color : INK.secondary },
            },
          ]
        }),
      }

    case 'pie': {
      // Total por serie en el rango (solo tiene sentido para indicadores sumables)
      const totals = data.series.map((s) => ({
        name: s.name,
        value: s.values.reduce<number>((acc, v) => acc + (v ?? 0), 0),
        itemStyle: { color: colorFor(opts.colorIndex(s.key)) },
      }))
      return {
        ...base,
        legend: { type: 'scroll', bottom: 0, textStyle: { color: INK.secondary } },
        series: [
          {
            type: 'pie',
            radius: ['40%', '70%'],
            data: totals,
            itemStyle: { borderColor: INK.surface, borderWidth: 2, borderRadius: 4 },
            label: { color: INK.secondary, formatter: '{b}: {d}%' },
          },
        ],
      }
    }

    case 'heatmap': {
      const values = data.series.flatMap((s) => s.values.filter((v): v is number => v !== null))
      return {
        ...base,
        legend: undefined,
        grid: { left: 8, right: 16, top: 40, bottom: 56, containLabel: true },
        xAxis: { ...categoryAxis, splitArea: { show: false } },
        yAxis: {
          type: 'category',
          data: data.series.map((s) => s.name),
          axisLabel: { color: INK.secondary },
          axisTick: { show: false },
        },
        visualMap: {
          min: values.length ? Math.min(...values) : 0,
          max: values.length ? Math.max(...values) : 1,
          calculable: true,
          orient: 'horizontal',
          left: 'center',
          bottom: 0,
          inRange: { color: SEQUENTIAL },
          textStyle: { color: INK.secondary },
        },
        series: [
          {
            type: 'heatmap',
            data: data.series.flatMap((s, y) => s.values.map((v, x) => [x, y, v ?? '-'])),
            itemStyle: { borderColor: INK.surface, borderWidth: 2 },
            label: { show: !!opts.showLabels, color: INK.primary },
          },
        ],
      }
    }
  }
}

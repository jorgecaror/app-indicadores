import { describe, expect, it } from 'vitest'
import { buildChartOption, CATEGORICAL, colorFor } from './chartOptions'
import type { ChartData } from './series'

const data: ChartData = {
  periods: ['2026-01-01', '2026-02-01'],
  periodLabels: ['ene 2026', 'feb 2026'],
  series: [
    { key: 'a', name: 'Norte', indicatorId: 'i', values: [1, 2], targets: [3, 3] },
    { key: 'b', name: 'Sur', indicatorId: 'i', values: [4, null], targets: [null, null] },
  ],
}

describe('colorFor', () => {
  it('asigna en orden fijo y sin generar tonos nuevos', () => {
    expect(colorFor(0)).toBe(CATEGORICAL[0])
    expect(colorFor(8)).toBe(CATEGORICAL[0])
  })
})

describe('buildChartOption', () => {
  const colorIndex = (k: string) => (k === 'a' ? 3 : 5)

  it('el color sigue a la entidad, no a su posición', () => {
    const opt = buildChartOption(data, { type: 'bar', colorIndex })
    expect(opt.color).toEqual([CATEGORICAL[3], CATEGORICAL[5]])
  })

  it('combo real vs meta usa un único eje Y', () => {
    const opt = buildChartOption(data, { type: 'combo_target', colorIndex })
    expect(Array.isArray(opt.yAxis)).toBe(false)
    expect((opt.series as unknown[]).length).toBe(4)
  })

  it('torta suma los valores del rango', () => {
    const opt = buildChartOption(data, { type: 'pie', colorIndex })
    const pie = (opt.series as { data: { value: number }[] }[])[0]!
    expect(pie.data.map((d) => d.value)).toEqual([3, 4])
  })

  it('heatmap produce celdas [x, y, valor]', () => {
    const opt = buildChartOption(data, { type: 'heatmap', colorIndex })
    const hm = (opt.series as { data: unknown[] }[])[0]!
    expect(hm.data).toContainEqual([1, 1, '-'])
  })
})

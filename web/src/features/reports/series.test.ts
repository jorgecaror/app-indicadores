import { describe, expect, it } from 'vitest'
import { achievement, buildChartData, toRpcFilters, unitLabel, type LabelContext } from './series'
import type { SeriesRow } from './types'

const ctx: LabelContext = {
  indicators: new Map([
    ['i1', { name: 'Asistencia', unit: null, decimals: 0, value_type: 'number' }],
    ['i2', { name: 'Visitas', unit: null, decimals: 0, value_type: 'number' }],
  ]),
  wards: new Map([
    ['w1', { name: 'Norte' }],
    ['w2', { name: 'Sur' }],
  ]),
  organizations: new Map([['o1', { name: 'Primaria' }]]),
  stakeName: 'Estaca',
}

const row = (p: Partial<SeriesRow>): SeriesRow => ({
  indicator_id: 'i1',
  frequency: 'monthly',
  period_start: '2026-01-01',
  period_end: '2026-01-31',
  ward_id: null,
  organization_id: null,
  value: 1,
  value_count: 1,
  target: null,
  ...p,
})

describe('toRpcFilters', () => {
  it('resuelve rango relativo y quita vacíos', () => {
    const f = toRpcFilters(
      { group_by: 'ward', relative_range: 'last_6_months', ward_ids: [], indicator_ids: ['i1'] },
      new Date(2026, 11, 1),
    )
    expect(f).toEqual({
      group_by: 'ward',
      indicator_ids: ['i1'],
      date_from: '2026-07-01',
      date_to: '2026-12-01',
    })
  })
})

describe('unitLabel', () => {
  it('etiqueta estaca, barrio y organización', () => {
    expect(unitLabel({ ward_id: null, organization_id: null }, ctx)).toBe('Estaca')
    expect(unitLabel({ ward_id: 'w1', organization_id: null }, ctx)).toBe('Norte')
    expect(unitLabel({ ward_id: 'w1', organization_id: 'o1' }, ctx)).toBe('Norte · Primaria')
  })
})

describe('buildChartData', () => {
  it('pivotea periodos × series y rellena huecos con null', () => {
    const data = buildChartData(
      [
        row({ ward_id: 'w1', period_start: '2026-01-01', value: 10, target: 12 }),
        row({ ward_id: 'w1', period_start: '2026-02-01', value: 11 }),
        row({ ward_id: 'w2', period_start: '2026-02-01', value: 5 }),
      ],
      ctx,
    )
    expect(data.periods).toEqual(['2026-01-01', '2026-02-01'])
    expect(data.series.map((s) => s.name)).toEqual(['Norte', 'Sur'])
    expect(data.series[0]!.values).toEqual([10, 11])
    expect(data.series[0]!.targets).toEqual([12, null])
    expect(data.series[1]!.values).toEqual([null, 5])
  })
  it('incluye el indicador en el nombre cuando hay varios', () => {
    const data = buildChartData([row({ indicator_id: 'i1' }), row({ indicator_id: 'i2' })], ctx)
    expect(data.series.map((s) => s.name)).toEqual(['Asistencia — Estaca', 'Visitas — Estaca'])
  })
})

describe('achievement', () => {
  it('calcula % de cumplimiento', () => {
    expect(achievement(75, 100)).toBe(75)
    expect(achievement(10, 0)).toBeNull()
    expect(achievement(null, 5)).toBeNull()
  })
})

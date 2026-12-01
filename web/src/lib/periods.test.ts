import { describe, expect, it } from 'vitest'
import {
  addPeriods,
  periodEnd,
  periodLabel,
  periodRange,
  periodStart,
  resolveRelativeRange,
} from './periods'

describe('periodStart', () => {
  it('semana inicia en domingo por defecto', () => {
    expect(periodStart('2020-01-08', 'weekly')).toBe('2020-01-05') // miércoles → domingo
    expect(periodStart('2020-01-05', 'weekly')).toBe('2020-01-05')
  })
  it('respeta inicio de semana configurable (lunes)', () => {
    expect(periodStart('2020-01-05', 'weekly', 1)).toBe('2019-12-30')
  })
  it('mes, trimestre, semestre y año', () => {
    expect(periodStart('2026-05-17', 'monthly')).toBe('2026-05-01')
    expect(periodStart('2026-05-17', 'quarterly')).toBe('2026-04-01')
    expect(periodStart('2026-05-17', 'semiannual')).toBe('2026-01-01')
    expect(periodStart('2026-08-02', 'semiannual')).toBe('2026-07-01')
    expect(periodStart('2026-08-02', 'annual')).toBe('2026-01-01')
  })
})

describe('periodEnd / addPeriods', () => {
  it('calcula fin inclusive', () => {
    expect(periodEnd('2026-02-01', 'monthly')).toBe('2026-02-28')
    expect(periodEnd('2026-01-04', 'weekly')).toBe('2026-01-10')
    expect(periodEnd('2026-07-01', 'semiannual')).toBe('2026-12-31')
  })
  it('avanza y retrocede periodos', () => {
    expect(addPeriods('2026-01-01', 'quarterly', 1)).toBe('2026-04-01')
    expect(addPeriods('2026-01-01', 'monthly', -1)).toBe('2025-12-01')
  })
})

describe('periodRange', () => {
  it('lista los periodos entre dos fechas', () => {
    expect(periodRange('2026-01-15', '2026-04-02', 'monthly')).toEqual([
      '2026-01-01',
      '2026-02-01',
      '2026-03-01',
      '2026-04-01',
    ])
  })
})

describe('periodLabel', () => {
  it('genera etiquetas legibles', () => {
    expect(periodLabel('2026-04-01', 'quarterly')).toBe('T2 2026')
    expect(periodLabel('2026-07-01', 'semiannual')).toBe('S2 2026')
    expect(periodLabel('2026-01-01', 'annual')).toBe('2026')
  })
})

describe('resolveRelativeRange', () => {
  it('últimos 6 meses incluye el mes actual', () => {
    expect(resolveRelativeRange('last_6_months', new Date(2026, 11, 1))).toEqual({
      date_from: '2026-07-01',
      date_to: '2026-12-01',
    })
  })
})

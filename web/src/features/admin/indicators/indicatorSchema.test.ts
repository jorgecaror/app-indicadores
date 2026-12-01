import { describe, expect, it } from 'vitest'
import { indicatorSchema } from './indicatorSchema'

const base = {
  code: 'ASIS',
  name: 'Asistencia',
  value_type: 'number',
  decimals: 0,
  min_value: '',
  max_value: '',
  frequency: 'weekly',
  capture_level: 'organization',
  aggregation: 'sum',
  active: true,
  sort_order: 1,
  organization_type_ids: [],
}

describe('indicatorSchema', () => {
  it('acepta un indicador válido y convierte vacíos a null', () => {
    const r = indicatorSchema.parse(base)
    expect(r.min_value).toBeNull()
  })
  it('rechaza agregación incompatible con Sí/No', () => {
    const r = indicatorSchema.safeParse({ ...base, value_type: 'boolean', aggregation: 'sum' })
    expect(r.success).toBe(false)
  })
  it('rechaza rango invertido y código inválido', () => {
    expect(indicatorSchema.safeParse({ ...base, min_value: 10, max_value: 1 }).success).toBe(false)
    expect(indicatorSchema.safeParse({ ...base, code: 'con espacio' }).success).toBe(false)
  })
})

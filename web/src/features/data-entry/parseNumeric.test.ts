import { describe, expect, it } from 'vitest'
import { parseNumeric } from './parseNumeric'

const ind = { decimals: 0, min_value: 0, max_value: 100 }

describe('parseNumeric', () => {
  it('acepta enteros y vacío', () => {
    expect(parseNumeric('12', ind)).toEqual({ ok: true, value: 12 })
    expect(parseNumeric('  ', ind)).toEqual({ ok: true, value: null })
  })
  it('acepta coma decimal según precisión', () => {
    expect(parseNumeric('1,5', { ...ind, decimals: 1 })).toEqual({ ok: true, value: 1.5 })
    expect(parseNumeric('1,55', { ...ind, decimals: 1 })).toEqual({
      ok: false,
      error: 'Máximo 1 decimales',
    })
    expect(parseNumeric('1.5', ind)).toEqual({ ok: false, error: 'Solo enteros' })
  })
  it('valida rango y formato', () => {
    expect(parseNumeric('-1', ind)).toEqual({ ok: false, error: 'Mínimo 0' })
    expect(parseNumeric('101', ind)).toEqual({ ok: false, error: 'Máximo 100' })
    expect(parseNumeric('abc', ind)).toEqual({ ok: false, error: 'Número inválido' })
  })
})

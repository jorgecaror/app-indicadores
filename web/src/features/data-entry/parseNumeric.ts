import type { Tables } from '@/types/database'

/** Valida y convierte el texto ingresado según la definición del indicador. */
export function parseNumeric(
  raw: string,
  indicator: Pick<Tables<'indicators'>, 'decimals' | 'min_value' | 'max_value'>,
): { ok: true; value: number | null } | { ok: false; error: string } {
  const text = raw.trim().replace(',', '.')
  if (text === '') return { ok: true, value: null }
  if (!/^-?\d+(\.\d+)?$/.test(text)) return { ok: false, error: 'Número inválido' }
  const value = Number(text)
  const decimals = text.includes('.') ? text.split('.')[1]!.length : 0
  if (decimals > indicator.decimals) {
    return {
      ok: false,
      error: indicator.decimals === 0 ? 'Solo enteros' : `Máximo ${indicator.decimals} decimales`,
    }
  }
  if (indicator.min_value !== null && value < indicator.min_value)
    return { ok: false, error: `Mínimo ${indicator.min_value}` }
  if (indicator.max_value !== null && value > indicator.max_value)
    return { ok: false, error: `Máximo ${indicator.max_value}` }
  return { ok: true, value }
}

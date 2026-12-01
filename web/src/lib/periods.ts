// Lógica de periodos espejo de public.period_start / public.period_end (ADR-0003).
// Fechas como string ISO 'YYYY-MM-DD' para evitar problemas de zona horaria.
import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  format,
  parseISO,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  subDays,
} from 'date-fns'
import { es } from 'date-fns/locale'

export const FREQUENCIES = ['weekly', 'monthly', 'quarterly', 'semiannual', 'annual'] as const
export type Frequency = (typeof FREQUENCIES)[number]

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: 'Semanal',
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  semiannual: 'Semestral',
  annual: 'Anual',
}

export function frequencyRank(f: Frequency): number {
  return FREQUENCIES.indexOf(f) + 1
}

export function toISODate(d: Date): string {
  return format(d, 'yyyy-MM-dd')
}

/** Inicio del periodo que contiene `date`. `weekStart`: 0 = domingo ... 6 = sábado. */
export function periodStart(date: string | Date, frequency: Frequency, weekStart = 0): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  switch (frequency) {
    case 'weekly':
      return toISODate(subDays(d, (d.getDay() - weekStart + 7) % 7))
    case 'monthly':
      return toISODate(startOfMonth(d))
    case 'quarterly':
      return toISODate(startOfQuarter(d))
    case 'semiannual':
      return toISODate(new Date(d.getFullYear(), d.getMonth() < 6 ? 0 : 6, 1))
    case 'annual':
      return toISODate(startOfYear(d))
  }
}

/** Avanza `n` periodos desde un inicio de periodo. */
export function addPeriods(start: string, frequency: Frequency, n: number): string {
  const d = parseISO(start)
  switch (frequency) {
    case 'weekly':
      return toISODate(addWeeks(d, n))
    case 'monthly':
      return toISODate(addMonths(d, n))
    case 'quarterly':
      return toISODate(addMonths(d, 3 * n))
    case 'semiannual':
      return toISODate(addMonths(d, 6 * n))
    case 'annual':
      return toISODate(addYears(d, n))
  }
}

/** Fin (inclusive) del periodo que inicia en `start`. */
export function periodEnd(start: string, frequency: Frequency): string {
  return toISODate(addDays(parseISO(addPeriods(start, frequency, 1)), -1))
}

/** Lista de inicios de periodo entre dos fechas (inclusive), en orden ascendente. */
export function periodRange(
  from: string,
  to: string,
  frequency: Frequency,
  weekStart = 0,
): string[] {
  const result: string[] = []
  let current = periodStart(from, frequency, weekStart)
  const last = periodStart(to, frequency, weekStart)
  while (current <= last) {
    result.push(current)
    current = addPeriods(current, frequency, 1)
  }
  return result
}

/** Etiqueta legible de un periodo. */
export function periodLabel(start: string, frequency: Frequency): string {
  const d = parseISO(start)
  switch (frequency) {
    case 'weekly':
      return `Sem. ${format(d, 'dd MMM yyyy', { locale: es })}`
    case 'monthly':
      return format(d, 'MMM yyyy', { locale: es })
    case 'quarterly':
      return `T${Math.floor(d.getMonth() / 3) + 1} ${d.getFullYear()}`
    case 'semiannual':
      return `S${d.getMonth() < 6 ? 1 : 2} ${d.getFullYear()}`
    case 'annual':
      return String(d.getFullYear())
  }
}

export const RELATIVE_RANGES = {
  last_12_weeks: { label: 'Últimas 12 semanas', frequency: 'weekly', count: 12 },
  last_6_months: { label: 'Últimos 6 meses', frequency: 'monthly', count: 6 },
  last_12_months: { label: 'Últimos 12 meses', frequency: 'monthly', count: 12 },
  last_4_quarters: { label: 'Últimos 4 trimestres', frequency: 'quarterly', count: 4 },
  current_year: { label: 'Año en curso', frequency: 'annual', count: 1 },
  last_3_years: { label: 'Últimos 3 años', frequency: 'annual', count: 3 },
} as const satisfies Record<string, { label: string; frequency: Frequency; count: number }>
export type RelativeRange = keyof typeof RELATIVE_RANGES

/** Convierte un rango relativo en fechas concretas respecto de `today`. */
export function resolveRelativeRange(
  range: RelativeRange,
  today: Date = new Date(),
  weekStart = 0,
): { date_from: string; date_to: string } {
  const { frequency, count } = RELATIVE_RANGES[range]
  const currentStart = periodStart(today, frequency, weekStart)
  return {
    date_from: addPeriods(currentStart, frequency, -(count - 1)),
    date_to: toISODate(today),
  }
}

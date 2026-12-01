import { clsx as cn } from 'clsx'
import { useState } from 'react'
import type { Tables } from '@/types/database'
import { parseNumeric } from './parseNumeric'

export type CellStatus = 'saving' | 'saved' | 'error' | undefined

export function ValueCell({
  indicator,
  existing,
  disabled,
  status,
  label,
  onSave,
}: {
  indicator: Tables<'indicators'>
  existing?: Tables<'indicator_values'>
  disabled: boolean
  status: CellStatus
  label: string
  onSave: (value: number | boolean | null, notes?: string | null) => void
}) {
  const initial =
    indicator.value_type === 'boolean'
      ? existing?.value_boolean === null || existing?.value_boolean === undefined
        ? ''
        : existing.value_boolean
          ? 'true'
          : 'false'
      : (existing?.value_numeric?.toString() ?? '')
  const [text, setText] = useState(initial)
  const [error, setError] = useState<string | null>(null)

  const ring = cn(
    'w-24 rounded-md border px-2 py-1 text-center text-sm tabular-nums focus:outline-none focus:ring-1',
    error || status === 'error'
      ? 'border-red-400 focus:ring-red-500'
      : status === 'saved'
        ? 'border-green-400 focus:ring-brand-500'
        : 'border-slate-300 focus:ring-brand-500',
    disabled && 'bg-slate-50 text-slate-500',
  )

  const commit = (next: string) => {
    if (next === initial) return
    if (indicator.value_type === 'boolean') {
      onSave(next === '' ? null : next === 'true')
      return
    }
    const parsed = parseNumeric(next, indicator)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    setError(null)
    onSave(parsed.value)
  }

  return (
    <div className="inline-flex flex-col items-center gap-0.5">
      {indicator.value_type === 'boolean' ? (
        <select
          aria-label={label}
          className={ring}
          value={text}
          disabled={disabled}
          onChange={(e) => {
            setText(e.target.value)
            commit(e.target.value)
          }}
        >
          <option value="">—</option>
          <option value="true">Sí</option>
          <option value="false">No</option>
        </select>
      ) : (
        <input
          aria-label={label}
          aria-invalid={!!error}
          inputMode="decimal"
          className={ring}
          value={text}
          disabled={disabled}
          onChange={(e) => {
            setText(e.target.value)
            setError(null)
          }}
          onBlur={() => commit(text)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
            if (e.key === 'Escape') {
              setText(initial)
              setError(null)
            }
          }}
        />
      )}
      <span className="h-4 text-[11px] leading-4" aria-live="polite">
        {error ? (
          <span className="text-red-600">{error}</span>
        ) : status === 'saving' ? (
          <span className="text-slate-400">Guardando…</span>
        ) : status === 'saved' ? (
          <span className="text-green-600">Guardado</span>
        ) : status === 'error' ? (
          <span className="text-red-600">Error</span>
        ) : existing?.notes ? (
          <span className="text-slate-400" title={existing.notes}>
            nota
          </span>
        ) : null}
      </span>
    </div>
  )
}

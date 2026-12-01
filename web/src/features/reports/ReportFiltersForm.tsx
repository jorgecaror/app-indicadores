import { useMemo } from 'react'
import { Checkbox, Field, Input, Select } from '@/components/ui'
import {
  FREQUENCIES,
  FREQUENCY_LABELS,
  RELATIVE_RANGES,
  type Frequency,
  type RelativeRange,
} from '@/lib/periods'
import {
  useCategories,
  useIndicators,
  useOrganizations,
  useOrganizationTypes,
  useWards,
} from '../catalog/hooks'
import { GROUP_BY_LABELS, type GroupBy, type ReportFilters } from './types'

function MultiSelect({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string
  label: string
  options: { id: string; label: string }[]
  value: string[] | undefined
  onChange: (v: string[]) => void
}) {
  return (
    <Field label={label} htmlFor={id} hint="Ctrl/Cmd + clic para varios. Vacío = todos.">
      <Select
        id={id}
        multiple
        size={Math.min(6, Math.max(3, options.length))}
        value={value ?? []}
        onChange={(e) => onChange(Array.from(e.target.selectedOptions, (o) => o.value))}
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </Select>
    </Field>
  )
}

/** Formulario de filtros reutilizado en Informes y en el constructor de gráficos. */
export function ReportFiltersForm({
  value,
  onChange,
}: {
  value: ReportFilters
  onChange: (next: ReportFilters) => void
}) {
  const { data: indicators } = useIndicators()
  const { data: categories } = useCategories()
  const { data: wards } = useWards()
  const { data: organizations } = useOrganizations()
  const { data: orgTypes } = useOrganizationTypes()
  const set = (patch: Partial<ReportFilters>) => onChange({ ...value, ...patch })

  const wardName = useMemo(() => new Map((wards ?? []).map((w) => [w.id, w.name])), [wards])
  const visibleOrgs = (organizations ?? []).filter(
    (o) => !value.ward_ids?.length || value.ward_ids.includes(o.ward_id),
  )
  const visibleIndicators = (indicators ?? []).filter(
    (i) =>
      !value.category_ids?.length || (i.category_id && value.category_ids.includes(i.category_id)),
  )

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MultiSelect
        id="f-categories"
        label="Categorías"
        options={(categories ?? []).map((c) => ({ id: c.id, label: c.name }))}
        value={value.category_ids}
        onChange={(v) => set({ category_ids: v })}
      />
      <MultiSelect
        id="f-indicators"
        label="Indicadores"
        options={visibleIndicators.map((i) => ({
          id: i.id,
          label: i.active ? i.name : `${i.name} (inactivo)`,
        }))}
        value={value.indicator_ids}
        onChange={(v) => set({ indicator_ids: v })}
      />
      <MultiSelect
        id="f-wards"
        label="Barrios"
        options={(wards ?? []).map((w) => ({ id: w.id, label: w.name }))}
        value={value.ward_ids}
        onChange={(v) => set({ ward_ids: v, organization_ids: [] })}
      />
      <MultiSelect
        id="f-orgs"
        label="Organizaciones"
        options={visibleOrgs.map((o) => ({
          id: o.id,
          label: `${wardName.get(o.ward_id) ?? ''} · ${o.name}`,
        }))}
        value={value.organization_ids}
        onChange={(v) => set({ organization_ids: v })}
      />
      <MultiSelect
        id="f-orgtypes"
        label="Tipos de organización"
        options={(orgTypes ?? []).map((t) => ({ id: t.id, label: t.name }))}
        value={value.organization_type_ids}
        onChange={(v) => set({ organization_type_ids: v })}
      />
      <div className="space-y-4">
        <Field
          label="Frecuencia"
          htmlFor="f-frequency"
          hint="Si es menor a la del indicador, se usa la del indicador."
        >
          <Select
            id="f-frequency"
            value={value.frequency ?? ''}
            onChange={(e) =>
              set({ frequency: (e.target.value || undefined) as Frequency | undefined })
            }
          >
            <option value="">La de cada indicador</option>
            {FREQUENCIES.map((f) => (
              <option key={f} value={f}>
                {FREQUENCY_LABELS[f]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Agrupar" htmlFor="f-group">
          <Select
            id="f-group"
            value={value.group_by}
            onChange={(e) => set({ group_by: e.target.value as GroupBy })}
          >
            {Object.entries(GROUP_BY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="space-y-4">
        <Field label="Rango" htmlFor="f-range">
          <Select
            id="f-range"
            value={value.relative_range ?? ''}
            onChange={(e) =>
              set({ relative_range: (e.target.value || undefined) as RelativeRange | undefined })
            }
          >
            <option value="">Fechas personalizadas</option>
            {Object.entries(RELATIVE_RANGES).map(([k, r]) => (
              <option key={k} value={k}>
                {r.label}
              </option>
            ))}
          </Select>
        </Field>
        {!value.relative_range && (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Desde" htmlFor="f-from">
              <Input
                id="f-from"
                type="date"
                value={value.date_from ?? ''}
                onChange={(e) => set({ date_from: e.target.value || undefined })}
              />
            </Field>
            <Field label="Hasta" htmlFor="f-to">
              <Input
                id="f-to"
                type="date"
                value={value.date_to ?? ''}
                onChange={(e) => set({ date_to: e.target.value || undefined })}
              />
            </Field>
          </div>
        )}
        <Checkbox
          label="Incluir metas"
          checked={!!value.include_targets}
          onChange={(e) => set({ include_targets: e.target.checked })}
        />
      </div>
    </div>
  )
}

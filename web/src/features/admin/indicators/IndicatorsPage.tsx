import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Field,
  Input,
  Loading,
  Modal,
  PageHeader,
  Select,
  Table,
  Td,
  Textarea,
  Th,
} from '@/components/ui'
import { errorMessage, unwrap } from '@/lib/errors'
import { FREQUENCIES, FREQUENCY_LABELS } from '@/lib/periods'
import { supabase } from '@/lib/supabase'
import {
  catalogKeys,
  useCategories,
  useIndicatorOrganizationTypes,
  useIndicators,
  useOrganizationTypes,
  type Indicator,
} from '../../catalog/hooks'
import { AGGREGATION_LABELS, CAPTURE_LEVEL_LABELS } from '../../reports/types'
import { useTableMutations } from '../shared'
import {
  BOOLEAN_AGGREGATIONS,
  indicatorSchema,
  NUMBER_AGGREGATIONS,
  type IndicatorForm,
  type IndicatorValues,
} from './indicatorSchema'

const EMPTY: IndicatorForm = {
  code: '',
  name: '',
  description: '',
  category_id: '',
  value_type: 'number',
  unit: '',
  decimals: 0,
  min_value: 0,
  max_value: '',
  frequency: 'weekly',
  capture_level: 'organization',
  aggregation: 'sum',
  active: true,
  sort_order: 0,
  organization_type_ids: [],
}

export default function IndicatorsPage() {
  const indicators = useIndicators()
  const categories = useCategories()
  const orgTypes = useOrganizationTypes()
  const indOrgTypes = useIndicatorOrganizationTypes()
  const queryClient = useQueryClient()
  const catM = useTableMutations('indicator_categories', [catalogKeys.categories])
  const indM = useTableMutations('indicators', [catalogKeys.indicators])
  const [editingId, setEditingId] = useState<string | null | undefined>(undefined) // undefined = cerrado, null = nuevo
  const [error, setError] = useState<string | null>(null)
  const [category, setCategory] = useState<{ id?: string; name: string } | null>(null)

  const form = useForm<IndicatorForm, unknown, IndicatorValues>({
    resolver: zodResolver(indicatorSchema),
    defaultValues: EMPTY,
  })
  const valueType = useWatch({ control: form.control, name: 'value_type' })
  const captureLevel = useWatch({ control: form.control, name: 'capture_level' })
  const { errors } = form.formState

  const categoryName = new Map((categories.data ?? []).map((c) => [c.id, c.name]))

  const openIndicator = (ind?: Indicator) => {
    setError(null)
    form.reset(
      ind
        ? {
            code: ind.code,
            name: ind.name,
            description: ind.description ?? '',
            category_id: ind.category_id ?? '',
            value_type: ind.value_type,
            unit: ind.unit ?? '',
            decimals: ind.decimals,
            min_value: ind.min_value ?? '',
            max_value: ind.max_value ?? '',
            frequency: ind.frequency,
            capture_level: ind.capture_level,
            aggregation: ind.aggregation,
            active: ind.active,
            sort_order: ind.sort_order,
            organization_type_ids: (indOrgTypes.data ?? [])
              .filter((t) => t.indicator_id === ind.id)
              .map((t) => t.organization_type_id),
          }
        : { ...EMPTY, sort_order: (indicators.data?.length ?? 0) + 1 },
    )
    setEditingId(ind?.id ?? null)
  }

  const submit = form.handleSubmit(async ({ organization_type_ids, ...v }) => {
    setError(null)
    try {
      const id = await indM.save.mutateAsync({
        id: editingId ?? undefined,
        values: {
          ...v,
          description: v.description || null,
          category_id: v.category_id || null,
          unit: v.unit || null,
          decimals: v.value_type === 'boolean' ? 0 : v.decimals,
          min_value: v.value_type === 'boolean' ? null : v.min_value,
          max_value: v.value_type === 'boolean' ? null : v.max_value,
        },
      })
      // Aplicabilidad por tipo de organización
      unwrap(await supabase.from('indicator_organization_types').delete().eq('indicator_id', id))
      if (v.capture_level === 'organization' && organization_type_ids.length) {
        unwrap(
          await supabase.from('indicator_organization_types').insert(
            organization_type_ids.map((organization_type_id) => ({
              indicator_id: id,
              organization_type_id,
            })),
          ),
        )
      }
      await queryClient.invalidateQueries({ queryKey: catalogKeys.indicatorOrgTypes })
      setEditingId(undefined)
    } catch (e) {
      setError(errorMessage(e))
    }
  })

  const saveCategory = async () => {
    if (!category) return
    try {
      await catM.save.mutateAsync({ id: category.id, values: { name: category.name } })
      setCategory(null)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (indicators.isPending || categories.isPending) return <Loading />

  const aggregations = valueType === 'boolean' ? BOOLEAN_AGGREGATIONS : NUMBER_AGGREGATIONS

  return (
    <>
      <PageHeader
        title="Indicadores"
        description="Define qué se mide, con qué frecuencia, en qué nivel y cómo se consolida."
        actions={<Button onClick={() => openIndicator()}>Nuevo indicador</Button>}
      />
      {error && editingId === undefined && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        <Card
          title="Categorías"
          className="lg:col-span-1"
          actions={
            <Button size="sm" onClick={() => setCategory({ name: '' })}>
              Agregar
            </Button>
          }
        >
          <ul className="divide-y divide-slate-100 text-sm">
            {(categories.data ?? []).map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <span>{c.name}</span>
                <span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCategory({ id: c.id, name: c.name })}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600"
                    onClick={() =>
                      confirm(`¿Eliminar la categoría "${c.name}"?`) &&
                      catM.remove.mutateAsync(c.id).catch((e) => setError(errorMessage(e)))
                    }
                  >
                    ✕
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Indicadores" className="lg:col-span-3">
          <Table>
            <thead>
              <tr>
                <Th>Indicador</Th>
                <Th>Frecuencia</Th>
                <Th>Nivel</Th>
                <Th>Consolidación</Th>
                <Th>Estado</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(indicators.data ?? []).map((ind) => (
                <tr key={ind.id}>
                  <Td>
                    <p className="font-medium">{ind.name}</p>
                    <p className="text-xs text-slate-500">
                      {ind.code}
                      {ind.category_id && ` · ${categoryName.get(ind.category_id)}`}
                      {ind.value_type === 'boolean' ? ' · Sí/No' : ind.unit ? ` · ${ind.unit}` : ''}
                    </p>
                  </Td>
                  <Td>{FREQUENCY_LABELS[ind.frequency]}</Td>
                  <Td>{CAPTURE_LEVEL_LABELS[ind.capture_level]}</Td>
                  <Td>{AGGREGATION_LABELS[ind.aggregation]}</Td>
                  <Td>
                    {ind.active ? <Badge tone="green">Activo</Badge> : <Badge>Inactivo</Badge>}
                  </Td>
                  <Td className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="sm" onClick={() => openIndicator(ind)}>
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600"
                      onClick={() =>
                        confirm(
                          `¿Eliminar "${ind.name}"? Si tiene datos no se podrá; desactívalo en su lugar.`,
                        ) && indM.remove.mutateAsync(ind.id).catch((e) => setError(errorMessage(e)))
                      }
                    >
                      Eliminar
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>

      <Modal
        open={!!category}
        title={category?.id ? 'Editar categoría' : 'Nueva categoría'}
        onClose={() => setCategory(null)}
        footer={
          <Button onClick={saveCategory} disabled={!category?.name.trim()}>
            Guardar
          </Button>
        }
      >
        {category && (
          <Field label="Nombre" htmlFor="c-name">
            <Input
              id="c-name"
              value={category.name}
              onChange={(e) => setCategory({ ...category, name: e.target.value })}
              autoFocus
            />
          </Field>
        )}
      </Modal>

      <Modal
        open={editingId !== undefined}
        title={editingId ? 'Editar indicador' : 'Nuevo indicador'}
        onClose={() => setEditingId(undefined)}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingId(undefined)}>
              Cancelar
            </Button>
            <Button onClick={submit} loading={form.formState.isSubmitting}>
              Guardar
            </Button>
          </>
        }
      >
        <form onSubmit={submit} className="space-y-4" noValidate>
          {error && <Alert>{error}</Alert>}
          {editingId && (
            <Alert variant="warning">
              Si el indicador ya tiene datos, no se puede cambiar su frecuencia, nivel ni tipo de
              valor.
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Código" htmlFor="i-code" error={errors.code?.message}>
              <Input id="i-code" {...form.register('code')} />
            </Field>
            <Field
              label="Nombre"
              htmlFor="i-name"
              error={errors.name?.message}
              className="sm:col-span-2"
            >
              <Input id="i-name" {...form.register('name')} />
            </Field>
          </div>
          <Field label="Descripción / instrucciones de llenado" htmlFor="i-desc">
            <Textarea id="i-desc" rows={2} {...form.register('description')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Categoría" htmlFor="i-cat">
              <Select id="i-cat" {...form.register('category_id')}>
                <option value="">Sin categoría</option>
                {(categories.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Frecuencia de captura" htmlFor="i-freq">
              <Select id="i-freq" {...form.register('frequency')}>
                {FREQUENCIES.map((f) => (
                  <option key={f} value={f}>
                    {FREQUENCY_LABELS[f]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Nivel de captura" htmlFor="i-level">
              <Select id="i-level" {...form.register('capture_level')}>
                {Object.entries(CAPTURE_LEVEL_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tipo de valor" htmlFor="i-type">
              <Select
                id="i-type"
                {...form.register('value_type', {
                  onChange: (e) =>
                    form.setValue('aggregation', e.target.value === 'boolean' ? 'pct_true' : 'sum'),
                })}
              >
                <option value="number">Número</option>
                <option value="boolean">Sí / No</option>
              </Select>
            </Field>
            <Field
              label="Consolidación"
              htmlFor="i-agg"
              error={errors.aggregation?.message}
              hint="Cómo se agrupan periodos y unidades."
            >
              <Select id="i-agg" {...form.register('aggregation')}>
                {aggregations.map((a) => (
                  <option key={a} value={a}>
                    {AGGREGATION_LABELS[a]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Orden" htmlFor="i-order">
              <Input id="i-order" type="number" {...form.register('sort_order')} />
            </Field>
          </div>
          {valueType === 'number' && (
            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Unidad" htmlFor="i-unit" hint="Ej. personas">
                <Input id="i-unit" {...form.register('unit')} />
              </Field>
              <Field label="Decimales" htmlFor="i-dec" error={errors.decimals?.message}>
                <Input id="i-dec" type="number" min={0} max={6} {...form.register('decimals')} />
              </Field>
              <Field label="Mínimo" htmlFor="i-min">
                <Input id="i-min" type="number" step="any" {...form.register('min_value')} />
              </Field>
              <Field label="Máximo" htmlFor="i-max" error={errors.max_value?.message}>
                <Input id="i-max" type="number" step="any" {...form.register('max_value')} />
              </Field>
            </div>
          )}
          {captureLevel === 'organization' && (
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-slate-700">
                Aplica a (vacío = todas las organizaciones)
              </legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {(orgTypes.data ?? []).map((t) => (
                  <Checkbox
                    key={t.id}
                    label={t.name}
                    value={t.id}
                    {...form.register('organization_type_ids')}
                  />
                ))}
              </div>
            </fieldset>
          )}
          <Checkbox label="Activo (visible para ingreso de datos)" {...form.register('active')} />
        </form>
      </Modal>
    </>
  )
}

import { z } from 'zod'
import { FREQUENCIES } from '@/lib/periods'

const optionalNumber = z.preprocess(
  (v) => (v === '' || v === null || v === undefined || Number.isNaN(v) ? null : Number(v)),
  z.number().nullable(),
)

export const NUMBER_AGGREGATIONS = ['sum', 'avg', 'last', 'max', 'min'] as const
export const BOOLEAN_AGGREGATIONS = ['count_true', 'pct_true', 'last'] as const

export const indicatorSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{1,40}$/, 'Solo letras, números, - y _ (máx. 40)'),
    name: z.string().trim().min(1, 'Requerido').max(200),
    description: z.string().trim().max(2000).optional(),
    category_id: z.string().optional(),
    value_type: z.enum(['number', 'boolean']),
    unit: z.string().trim().max(30).optional(),
    decimals: z.coerce.number().int().min(0).max(6),
    min_value: optionalNumber,
    max_value: optionalNumber,
    frequency: z.enum(FREQUENCIES),
    capture_level: z.enum(['organization', 'ward', 'stake']),
    aggregation: z.enum(['sum', 'avg', 'last', 'max', 'min', 'count_true', 'pct_true']),
    active: z.boolean(),
    sort_order: z.coerce.number().int(),
    organization_type_ids: z.array(z.string()),
  })
  .refine((v) => v.min_value === null || v.max_value === null || v.min_value <= v.max_value, {
    message: 'El mínimo debe ser menor o igual al máximo',
    path: ['max_value'],
  })
  .refine(
    (v) =>
      (v.value_type === 'number'
        ? (NUMBER_AGGREGATIONS as readonly string[])
        : BOOLEAN_AGGREGATIONS
      ).includes(v.aggregation),
    { message: 'Agregación no válida para el tipo de valor', path: ['aggregation'] },
  )

export type IndicatorForm = z.input<typeof indicatorSchema>
export type IndicatorValues = z.output<typeof indicatorSchema>

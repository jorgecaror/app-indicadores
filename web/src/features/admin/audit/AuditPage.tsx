import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Loading,
  Modal,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
} from '@/components/ui'
import { errorMessage, unwrap } from '@/lib/errors'
import { defineSheet, exportToExcel } from '@/lib/excel'
import { supabase } from '@/lib/supabase'
import type { Json, Tables } from '@/types/database'

type AuditRow = Tables<'audit_log'>
const PAGE_SIZE = 50

const TABLE_LABELS: Record<string, string> = {
  indicator_values: 'Valores',
  indicator_targets: 'Metas',
  indicators: 'Indicadores',
  indicator_categories: 'Categorías',
  indicator_organization_types: 'Aplicabilidad de indicadores',
  wards: 'Barrios',
  organizations: 'Organizaciones',
  organization_types: 'Tipos de organización',
  profiles: 'Usuarios',
  user_assignments: 'Asignaciones',
  chart_definitions: 'Gráficos',
  dashboards: 'Tableros',
  dashboard_items: 'Elementos de tablero',
  app_settings: 'Configuración',
  stake: 'Estaca',
}

const ACTION_LABELS: Record<string, { label: string; tone: 'green' | 'blue' | 'red' }> = {
  INSERT: { label: 'Creación', tone: 'green' },
  UPDATE: { label: 'Modificación', tone: 'blue' },
  DELETE: { label: 'Eliminación', tone: 'red' },
}

interface Filters {
  table: string
  action: string
  user: string
  from: string
  to: string
}

function buildQuery(f: Filters) {
  let q = supabase
    .from('audit_log')
    .select('*', { count: 'exact' })
    .order('changed_at', { ascending: false })
  if (f.table) q = q.eq('table_name', f.table)
  if (f.action) q = q.eq('action', f.action)
  if (f.user) q = q.ilike('changed_by_email', `%${f.user}%`)
  if (f.from) q = q.gte('changed_at', `${f.from}T00:00:00`)
  if (f.to) q = q.lte('changed_at', `${f.to}T23:59:59.999`)
  return q
}

const fmt = (v: Json | undefined) =>
  v === undefined || v === null ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v)

export default function AuditPage() {
  const [filters, setFilters] = useState<Filters>({
    table: '',
    action: '',
    user: '',
    from: '',
    to: '',
  })
  const [page, setPage] = useState(0)
  const [detail, setDetail] = useState<AuditRow | null>(null)
  const [error, setError] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['admin', 'audit', filters, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await buildQuery(filters).range(
        page * PAGE_SIZE,
        page * PAGE_SIZE + PAGE_SIZE - 1,
      )
      return { rows: unwrap(res), count: res.count ?? 0 }
    },
  })

  const set = (patch: Partial<Filters>) => {
    setFilters({ ...filters, ...patch })
    setPage(0)
  }

  const exportAll = async () => {
    try {
      const rows = unwrap(await buildQuery(filters).limit(20_000))
      await exportToExcel(
        [
          defineSheet<AuditRow>({
            name: 'Auditoría',
            rows,
            columns: [
              {
                header: 'Fecha',
                key: 'd',
                width: 22,
                value: (r) => new Date(r.changed_at).toLocaleString('es-CL'),
              },
              {
                header: 'Usuario',
                key: 'u',
                width: 30,
                value: (r) => r.changed_by_email ?? 'sistema',
              },
              {
                header: 'Acción',
                key: 'a',
                value: (r) => ACTION_LABELS[r.action]?.label ?? r.action,
              },
              {
                header: 'Tabla',
                key: 't',
                width: 24,
                value: (r) => TABLE_LABELS[r.table_name] ?? r.table_name,
              },
              { header: 'Registro', key: 'r', width: 38, value: (r) => r.record_id },
              {
                header: 'Campos',
                key: 'f',
                width: 30,
                value: (r) => r.changed_fields?.join(', ') ?? '',
              },
              {
                header: 'Antes',
                key: 'o',
                width: 60,
                value: (r) => (r.old_data ? JSON.stringify(r.old_data) : ''),
              },
              {
                header: 'Después',
                key: 'n',
                width: 60,
                value: (r) => (r.new_data ? JSON.stringify(r.new_data) : ''),
              },
            ],
          }),
        ],
        {
          fileName: `auditoria-${new Date().toISOString().slice(0, 10)}`,
          filters: [
            ['Tabla', filters.table ? (TABLE_LABELS[filters.table] ?? filters.table) : 'Todas'],
            ['Acción', filters.action ? ACTION_LABELS[filters.action]!.label : 'Todas'],
            ['Usuario', filters.user || 'Todos'],
            ['Desde', filters.from || '—'],
            ['Hasta', filters.to || '—'],
          ],
        },
      )
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const total = query.data?.count ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <>
      <PageHeader
        title="Auditoría"
        description="Registro inmutable de todos los cambios: quién, cuándo y qué se modificó."
        actions={
          <Button variant="secondary" onClick={exportAll}>
            Exportar Excel
          </Button>
        }
      />
      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}
      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Tabla" htmlFor="a-table">
            <Select
              id="a-table"
              value={filters.table}
              onChange={(e) => set({ table: e.target.value })}
            >
              <option value="">Todas</option>
              {Object.entries(TABLE_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Acción" htmlFor="a-action">
            <Select
              id="a-action"
              value={filters.action}
              onChange={(e) => set({ action: e.target.value })}
            >
              <option value="">Todas</option>
              {Object.entries(ACTION_LABELS).map(([k, a]) => (
                <option key={k} value={k}>
                  {a.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Usuario (correo)" htmlFor="a-user">
            <Input
              id="a-user"
              value={filters.user}
              onChange={(e) => set({ user: e.target.value })}
            />
          </Field>
          <Field label="Desde" htmlFor="a-from">
            <Input
              id="a-from"
              type="date"
              value={filters.from}
              onChange={(e) => set({ from: e.target.value })}
            />
          </Field>
          <Field label="Hasta" htmlFor="a-to">
            <Input
              id="a-to"
              type="date"
              value={filters.to}
              onChange={(e) => set({ to: e.target.value })}
            />
          </Field>
        </div>
      </Card>

      <Card title={`${total.toLocaleString('es-CL')} registros`}>
        {query.isPending ? (
          <Loading />
        ) : query.error ? (
          <Alert>{errorMessage(query.error)}</Alert>
        ) : !query.data.rows.length ? (
          <EmptyState title="Sin registros para los filtros" />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Fecha</Th>
                  <Th>Usuario</Th>
                  <Th>Acción</Th>
                  <Th>Tabla</Th>
                  <Th>Campos</Th>
                  <Th />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {query.data.rows.map((r) => (
                  <tr key={r.id}>
                    <Td className="whitespace-nowrap">
                      {new Date(r.changed_at).toLocaleString('es-CL')}
                    </Td>
                    <Td>{r.changed_by_email ?? <span className="text-slate-400">sistema</span>}</Td>
                    <Td>
                      <Badge tone={ACTION_LABELS[r.action]?.tone}>
                        {ACTION_LABELS[r.action]?.label ?? r.action}
                      </Badge>
                    </Td>
                    <Td>{TABLE_LABELS[r.table_name] ?? r.table_name}</Td>
                    <Td className="max-w-xs truncate text-xs text-slate-500">
                      {r.changed_fields?.join(', ')}
                    </Td>
                    <Td className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setDetail(r)}>
                        Ver
                      </Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <span>
                Página {page + 1} de {pages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage(page - 1)}
                >
                  Anterior
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page + 1 >= pages}
                  onClick={() => setPage(page + 1)}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <Modal open={!!detail} title="Detalle del cambio" size="lg" onClose={() => setDetail(null)}>
        {detail && <AuditDiff row={detail} />}
      </Modal>
    </>
  )
}

function AuditDiff({ row }: { row: AuditRow }) {
  const oldData = (row.old_data ?? {}) as Record<string, Json>
  const newData = (row.new_data ?? {}) as Record<string, Json>
  const keys = [...new Set([...Object.keys(oldData), ...Object.keys(newData)])].sort()
  const changed = new Set(row.changed_fields ?? [])
  return (
    <div className="space-y-3 text-sm">
      <p className="text-slate-600">
        {row.changed_by_email ?? 'sistema'} · {new Date(row.changed_at).toLocaleString('es-CL')} ·{' '}
        {TABLE_LABELS[row.table_name] ?? row.table_name} ·{' '}
        <span className="font-mono text-xs">{row.record_id}</span>
      </p>
      <Table>
        <thead>
          <tr>
            <Th>Campo</Th>
            <Th>Antes</Th>
            <Th>Después</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {keys.map((k) => (
            <tr key={k} className={changed.has(k) ? 'bg-amber-50' : undefined}>
              <Td className="font-mono text-xs">{k}</Td>
              <Td className="font-mono text-xs break-all">{fmt(oldData[k])}</Td>
              <Td className="font-mono text-xs break-all">{fmt(newData[k])}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  )
}

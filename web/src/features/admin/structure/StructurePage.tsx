import { useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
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
import { errorMessage } from '@/lib/errors'
import { catalogKeys, useOrganizations, useOrganizationTypes, useWards } from '../../catalog/hooks'
import { useTableMutations } from '../shared'

type Editing =
  | { kind: 'ward'; id?: string; name: string; code: string; sort_order: number; active: boolean }
  | {
      kind: 'type'
      id?: string
      name: string
      description: string
      sort_order: number
      active: boolean
    }
  | {
      kind: 'org'
      id?: string
      name: string
      ward_id: string
      organization_type_id: string
      sort_order: number
      active: boolean
    }

export default function StructurePage() {
  const wards = useWards()
  const types = useOrganizationTypes()
  const orgs = useOrganizations()
  const wardM = useTableMutations('wards', [catalogKeys.wards])
  const typeM = useTableMutations('organization_types', [catalogKeys.organizationTypes])
  const orgM = useTableMutations('organizations', [catalogKeys.organizations])
  const [editing, setEditing] = useState<Editing | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [wardFilter, setWardFilter] = useState('')

  const typeName = new Map((types.data ?? []).map((t) => [t.id, t.name]))
  const wardName = new Map((wards.data ?? []).map((w) => [w.id, w.name]))

  const run = async (fn: () => Promise<unknown>) => {
    setError(null)
    try {
      await fn()
      setEditing(null)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const submit = () => {
    if (!editing) return
    const { kind, id, ...values } = editing
    if (kind === 'ward') {
      const v = values as Omit<Extract<Editing, { kind: 'ward' }>, 'kind' | 'id'>
      return run(() => wardM.save.mutateAsync({ id, values: { ...v, code: v.code || null } }))
    }
    if (kind === 'type') {
      const v = values as Omit<Extract<Editing, { kind: 'type' }>, 'kind' | 'id'>
      return run(() =>
        typeM.save.mutateAsync({ id, values: { ...v, description: v.description || null } }),
      )
    }
    const v = values as Omit<Extract<Editing, { kind: 'org' }>, 'kind' | 'id'>
    return run(() => orgM.save.mutateAsync({ id, values: v }))
  }

  const remove = (label: string, fn: () => Promise<unknown>) => {
    if (
      !confirm(
        `¿Eliminar "${label}"? Si tiene datos asociados no se podrá eliminar; en ese caso desactívalo.`,
      )
    )
      return
    void run(fn)
  }

  if (wards.isPending || types.isPending || orgs.isPending) return <Loading />

  const filteredOrgs = (orgs.data ?? []).filter((o) => !wardFilter || o.ward_id === wardFilter)

  return (
    <>
      <PageHeader
        title="Barrios y organizaciones"
        description="Estructura de la estaca. Desactiva en lugar de eliminar cuando existan datos históricos."
      />
      {error && !editing && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card
          title="Barrios"
          actions={
            <Button
              size="sm"
              onClick={() =>
                setEditing({
                  kind: 'ward',
                  name: '',
                  code: '',
                  sort_order: (wards.data?.length ?? 0) + 1,
                  active: true,
                })
              }
            >
              Agregar
            </Button>
          }
        >
          <Table>
            <thead>
              <tr>
                <Th>Nombre</Th>
                <Th>Código</Th>
                <Th>Estado</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(wards.data ?? []).map((w) => (
                <tr key={w.id}>
                  <Td className="font-medium">{w.name}</Td>
                  <Td>{w.code}</Td>
                  <Td>{w.active ? <Badge tone="green">Activo</Badge> : <Badge>Inactivo</Badge>}</Td>
                  <Td className="text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setEditing({
                          kind: 'ward',
                          id: w.id,
                          name: w.name,
                          code: w.code ?? '',
                          sort_order: w.sort_order,
                          active: w.active,
                        })
                      }
                    >
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600"
                      onClick={() => remove(w.name, () => wardM.remove.mutateAsync(w.id))}
                    >
                      Eliminar
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>

        <Card
          title="Tipos de organización / clase"
          actions={
            <Button
              size="sm"
              onClick={() =>
                setEditing({
                  kind: 'type',
                  name: '',
                  description: '',
                  sort_order: (types.data?.length ?? 0) + 1,
                  active: true,
                })
              }
            >
              Agregar
            </Button>
          }
        >
          <Table>
            <thead>
              <tr>
                <Th>Nombre</Th>
                <Th>Estado</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(types.data ?? []).map((t) => (
                <tr key={t.id}>
                  <Td className="font-medium">{t.name}</Td>
                  <Td>{t.active ? <Badge tone="green">Activo</Badge> : <Badge>Inactivo</Badge>}</Td>
                  <Td className="text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setEditing({
                          kind: 'type',
                          id: t.id,
                          name: t.name,
                          description: t.description ?? '',
                          sort_order: t.sort_order,
                          active: t.active,
                        })
                      }
                    >
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600"
                      onClick={() => remove(t.name, () => typeM.remove.mutateAsync(t.id))}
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

      <Card
        className="mt-6"
        title="Organizaciones y clases"
        actions={
          <>
            <Select
              aria-label="Filtrar por barrio"
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              className="w-48"
            >
              <option value="">Todos los barrios</option>
              {(wards.data ?? []).map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>
            <Button
              size="sm"
              disabled={!wards.data?.length || !types.data?.length}
              onClick={() =>
                setEditing({
                  kind: 'org',
                  name: '',
                  ward_id: wardFilter || wards.data![0]!.id,
                  organization_type_id: types.data![0]!.id,
                  sort_order: 0,
                  active: true,
                })
              }
            >
              Agregar
            </Button>
          </>
        }
      >
        <Table>
          <thead>
            <tr>
              <Th>Barrio</Th>
              <Th>Nombre</Th>
              <Th>Tipo</Th>
              <Th>Estado</Th>
              <Th />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredOrgs.map((o) => (
              <tr key={o.id}>
                <Td>{wardName.get(o.ward_id)}</Td>
                <Td className="font-medium">{o.name}</Td>
                <Td>{typeName.get(o.organization_type_id)}</Td>
                <Td>{o.active ? <Badge tone="green">Activo</Badge> : <Badge>Inactivo</Badge>}</Td>
                <Td className="text-right whitespace-nowrap">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setEditing({
                        kind: 'org',
                        id: o.id,
                        name: o.name,
                        ward_id: o.ward_id,
                        organization_type_id: o.organization_type_id,
                        sort_order: o.sort_order,
                        active: o.active,
                      })
                    }
                  >
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600"
                    onClick={() => remove(o.name, () => orgM.remove.mutateAsync(o.id))}
                  >
                    Eliminar
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Modal
        open={!!editing}
        title={editing?.id ? 'Editar' : 'Agregar'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button onClick={submit} disabled={!editing?.name.trim()}>
              Guardar
            </Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <Field label="Nombre" htmlFor="s-name">
              <Input
                id="s-name"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                autoFocus
              />
            </Field>
            {editing.kind === 'ward' && (
              <Field label="Código (opcional)" htmlFor="s-code">
                <Input
                  id="s-code"
                  value={editing.code}
                  maxLength={30}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                />
              </Field>
            )}
            {editing.kind === 'type' && (
              <Field label="Descripción (opcional)" htmlFor="s-desc">
                <Input
                  id="s-desc"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </Field>
            )}
            {editing.kind === 'org' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Barrio" htmlFor="s-ward">
                  <Select
                    id="s-ward"
                    value={editing.ward_id}
                    onChange={(e) => setEditing({ ...editing, ward_id: e.target.value })}
                  >
                    {(wards.data ?? []).map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Tipo" htmlFor="s-type">
                  <Select
                    id="s-type"
                    value={editing.organization_type_id}
                    onChange={(e) =>
                      setEditing({ ...editing, organization_type_id: e.target.value })
                    }
                  >
                    {(types.data ?? []).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Orden" htmlFor="s-order">
                <Input
                  id="s-order"
                  type="number"
                  value={editing.sort_order}
                  onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })}
                />
              </Field>
              <Field label="Estado" htmlFor="s-active">
                <Select
                  id="s-active"
                  value={editing.active ? '1' : '0'}
                  onChange={(e) => setEditing({ ...editing, active: e.target.value === '1' })}
                >
                  <option value="1">Activo</option>
                  <option value="0">Inactivo</option>
                </Select>
              </Field>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

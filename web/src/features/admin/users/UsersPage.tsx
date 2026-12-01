import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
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
import { errorMessage, unwrap } from '@/lib/errors'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'
import { useAuth } from '../../auth/useAuth'
import { ASSIGNABLE_ROLES, ROLE_LABELS, roleScope, type AppRole } from '../../auth/roles'
import { useOrganizations, useWards } from '../../catalog/hooks'

type Profile = Tables<'profiles'>
type Assignment = Tables<'user_assignments'>

const usersKey = ['admin', 'users']

async function callAdminUsers(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-users', { body })
  if (error) {
    // Intentar extraer el mensaje del cuerpo de la respuesta
    const ctx = (error as { context?: Response }).context
    const payload = ctx ? await ctx.json().catch(() => null) : null
    throw new Error(payload?.error ?? error.message)
  }
  return data as { user_id: string }
}

interface FormState {
  id?: string
  email: string
  full_name: string
  role: AppRole
  active: boolean
  wardIds: string[]
  organizationIds: string[]
}

const EMPTY_FORM: FormState = {
  email: '',
  full_name: '',
  role: 'ward_editor',
  active: true,
  wardIds: [],
  organizationIds: [],
}

export default function UsersPage() {
  const { profile: me, isSuperAdmin } = useAuth()
  const queryClient = useQueryClient()
  const { data: wards } = useWards()
  const { data: organizations } = useOrganizations()
  const [form, setForm] = useState<FormState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [transferTo, setTransferTo] = useState('')

  const usersQuery = useQuery({
    queryKey: usersKey,
    queryFn: async () => {
      const [profiles, assignments] = await Promise.all([
        supabase.from('profiles').select('*').order('email'),
        supabase.from('user_assignments').select('*'),
      ])
      return { profiles: unwrap(profiles), assignments: unwrap(assignments) }
    },
  })

  const assignmentsByUser = useMemo(() => {
    const map = new Map<string, Assignment[]>()
    for (const a of usersQuery.data?.assignments ?? [])
      map.set(a.user_id, [...(map.get(a.user_id) ?? []), a])
    return map
  }, [usersQuery.data])

  const wardName = new Map((wards ?? []).map((w) => [w.id, w.name]))
  const orgById = new Map((organizations ?? []).map((o) => [o.id, o]))

  const invalidate = () => queryClient.invalidateQueries({ queryKey: usersKey })

  const save = useMutation({
    mutationFn: async (f: FormState) => {
      const scope = roleScope(f.role)
      const assignments =
        scope === 'ward'
          ? f.wardIds.map((ward_id) => ({ ward_id, organization_id: null }))
          : scope === 'organization'
            ? f.organizationIds.map((id) => ({
                ward_id: orgById.get(id)!.ward_id,
                organization_id: id,
              }))
            : []

      if (!f.id) {
        await callAdminUsers({
          action: 'create',
          email: f.email,
          full_name: f.full_name || undefined,
          role: f.role,
          assignments,
        })
        return
      }
      const current = usersQuery.data!.profiles.find((p) => p.id === f.id)!
      if (current.email !== f.email.trim().toLowerCase()) {
        await callAdminUsers({ action: 'update_email', user_id: f.id, email: f.email })
      }
      const updated = unwrap(
        await supabase
          .from('profiles')
          .update({ full_name: f.full_name || null, role: f.role, active: f.active })
          .eq('id', f.id)
          .select('id'),
      )
      if (updated.length === 0) throw { code: '42501' }
      // Reemplazar asignaciones
      unwrap(await supabase.from('user_assignments').delete().eq('user_id', f.id))
      if (assignments.length) {
        unwrap(
          await supabase
            .from('user_assignments')
            .insert(assignments.map((a) => ({ ...a, user_id: f.id! }))),
        )
      }
    },
    onSuccess: async () => {
      await invalidate()
      setForm(null)
      setError(null)
    },
    onError: (e) => setError(errorMessage(e)),
  })

  const remove = useMutation({
    mutationFn: (userId: string) => callAdminUsers({ action: 'delete', user_id: userId }),
    onSuccess: invalidate,
    onError: (e) => setError(errorMessage(e)),
  })

  const transfer = useMutation({
    mutationFn: async (userId: string) =>
      unwrap(await supabase.rpc('transfer_super_admin', { p_new_user_id: userId })),
    onSuccess: () => window.location.reload(),
    onError: (e) => setError(errorMessage(e)),
  })

  const openEdit = (p: Profile) => {
    const assigned = assignmentsByUser.get(p.id) ?? []
    setError(null)
    setForm({
      id: p.id,
      email: p.email,
      full_name: p.full_name ?? '',
      role: p.role,
      active: p.active,
      wardIds: [...new Set(assigned.filter((a) => !a.organization_id).map((a) => a.ward_id))],
      organizationIds: assigned.filter((a) => a.organization_id).map((a) => a.organization_id!),
    })
  }

  const profiles = (usersQuery.data?.profiles ?? []).filter(
    (p) =>
      !search || `${p.email} ${p.full_name ?? ''}`.toLowerCase().includes(search.toLowerCase()),
  )

  const describeAssignments = (p: Profile) => {
    const scope = roleScope(p.role)
    if (scope === 'all') return <span className="text-slate-400">Toda la estaca</span>
    const list = (assignmentsByUser.get(p.id) ?? []).map((a) =>
      a.organization_id
        ? `${wardName.get(a.ward_id) ?? ''} · ${orgById.get(a.organization_id)?.name ?? ''}`
        : wardName.get(a.ward_id),
    )
    return list.length ? list.join(', ') : <Badge tone="amber">Sin asignación</Badge>
  }

  const editingSuperAdmin =
    form?.id && usersQuery.data?.profiles.find((p) => p.id === form.id)?.role === 'super_admin'

  return (
    <>
      <PageHeader
        title="Usuarios"
        description="Solo los correos registrados aquí pueden ingresar. El administrador general no puede ser modificado por otros administradores."
        actions={
          <Button
            onClick={() => {
              setError(null)
              setForm({ ...EMPTY_FORM })
            }}
          >
            Nuevo usuario
          </Button>
        }
      />
      {error && !form && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <Card>
        <Input
          placeholder="Buscar por correo o nombre…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mb-4 max-w-sm"
        />
        {usersQuery.isPending ? (
          <Loading />
        ) : usersQuery.error ? (
          <Alert>{errorMessage(usersQuery.error)}</Alert>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Usuario</Th>
                <Th>Perfil</Th>
                <Th>Asignación</Th>
                <Th>Estado</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profiles.map((p) => {
                const protectedRow = p.role === 'super_admin' && !isSuperAdmin
                return (
                  <tr key={p.id}>
                    <Td>
                      <p className="font-medium">{p.full_name || '—'}</p>
                      <p className="text-xs text-slate-500">{p.email}</p>
                    </Td>
                    <Td>
                      <Badge tone={p.role === 'super_admin' ? 'blue' : 'slate'}>
                        {ROLE_LABELS[p.role]}
                      </Badge>
                    </Td>
                    <Td className="max-w-xs text-xs">{describeAssignments(p)}</Td>
                    <Td>
                      {p.active ? (
                        <Badge tone="green">Activo</Badge>
                      ) : (
                        <Badge tone="red">Inactivo</Badge>
                      )}
                    </Td>
                    <Td className="text-right whitespace-nowrap">
                      {!protectedRow && (
                        <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                          Editar
                        </Button>
                      )}
                      {!protectedRow && p.role !== 'super_admin' && p.id !== me?.id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                          onClick={() => {
                            if (
                              confirm(
                                `¿Eliminar definitivamente a ${p.email}? Sus datos ingresados se conservan.`,
                              )
                            )
                              remove.mutate(p.id)
                          }}
                        >
                          Eliminar
                        </Button>
                      )}
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>

      {isSuperAdmin && (
        <Card title="Traspasar rol de administrador general" className="mt-6">
          <p className="mb-3 text-sm text-slate-600">
            El usuario elegido pasará a ser administrador general y tú quedarás como administrador.
          </p>
          <div className="flex flex-wrap gap-2">
            <Select
              value={transferTo}
              onChange={(e) => setTransferTo(e.target.value)}
              className="max-w-sm"
              aria-label="Nuevo administrador general"
            >
              <option value="">Selecciona un usuario activo…</option>
              {(usersQuery.data?.profiles ?? [])
                .filter((p) => p.active && p.id !== me?.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.email}
                  </option>
                ))}
            </Select>
            <Button
              variant="danger"
              disabled={!transferTo}
              loading={transfer.isPending}
              onClick={() => {
                if (confirm('¿Confirmas el traspaso del rol de administrador general?'))
                  transfer.mutate(transferTo)
              }}
            >
              Traspasar
            </Button>
          </div>
        </Card>
      )}

      <Modal
        open={!!form}
        title={form?.id ? 'Editar usuario' : 'Nuevo usuario'}
        onClose={() => setForm(null)}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setForm(null)}>
              Cancelar
            </Button>
            <Button
              loading={save.isPending}
              onClick={() => form && save.mutate(form)}
              disabled={!form?.email}
            >
              Guardar
            </Button>
          </>
        }
      >
        {form && (
          <div className="space-y-4">
            {error && <Alert>{error}</Alert>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Correo" htmlFor="u-email">
                <Input
                  id="u-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </Field>
              <Field label="Nombre" htmlFor="u-name">
                <Input
                  id="u-name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                />
              </Field>
              <Field label="Perfil" htmlFor="u-role">
                <Select
                  id="u-role"
                  value={form.role}
                  disabled={!!editingSuperAdmin || form.id === me?.id}
                  onChange={(e) => setForm({ ...form, role: e.target.value as AppRole })}
                >
                  {(editingSuperAdmin ? (['super_admin'] as AppRole[]) : ASSIGNABLE_ROLES).map(
                    (r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ),
                  )}
                </Select>
              </Field>
              {form.id && (
                <Field label="Estado" htmlFor="u-active">
                  <Select
                    id="u-active"
                    value={form.active ? '1' : '0'}
                    disabled={!!editingSuperAdmin || form.id === me?.id}
                    onChange={(e) => setForm({ ...form, active: e.target.value === '1' })}
                  >
                    <option value="1">Activo</option>
                    <option value="0">Inactivo (no puede ingresar)</option>
                  </Select>
                </Field>
              )}
            </div>

            {roleScope(form.role) === 'ward' && (
              <Field
                label="Barrios asignados"
                htmlFor="u-wards"
                hint="Ctrl/Cmd + clic para varios."
              >
                <Select
                  id="u-wards"
                  multiple
                  size={6}
                  value={form.wardIds}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      wardIds: Array.from(e.target.selectedOptions, (o) => o.value),
                    })
                  }
                >
                  {(wards ?? []).map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            {roleScope(form.role) === 'organization' && (
              <Field
                label="Organizaciones asignadas"
                htmlFor="u-orgs"
                hint="Ctrl/Cmd + clic para varias."
              >
                <Select
                  id="u-orgs"
                  multiple
                  size={10}
                  value={form.organizationIds}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      organizationIds: Array.from(e.target.selectedOptions, (o) => o.value),
                    })
                  }
                >
                  {(wards ?? []).map((w) => (
                    <optgroup key={w.id} label={w.name}>
                      {(organizations ?? [])
                        .filter((o) => o.ward_id === w.id)
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
            )}
            {!form.id && (
              <Alert variant="info">
                Al guardar, la persona podrá ingresar en la plataforma con su correo; recibirá un
                código de acceso cada vez que inicie sesión.
              </Alert>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}

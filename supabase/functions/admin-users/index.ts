// Edge Function: gestión de usuarios que requiere privilegios de Auth (service role).
// Acciones: create | update_email | delete.
// Los cambios en profiles/user_assignments se hacen con el JWT del administrador
// para que apliquen RLS, el trigger protect_profiles y la auditoría con su autoría.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@4'
import { corsHeaders, json } from '../_shared/cors.ts'

const assignmentSchema = z.object({
  ward_id: z.guid(),
  organization_id: z.guid().nullable().optional(),
})

const roleSchema = z.enum(['admin', 'ward_editor', 'ward_viewer', 'org_editor'])

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create'),
    email: z.email().transform((e) => e.toLowerCase().trim()),
    full_name: z.string().trim().max(150).optional(),
    role: roleSchema,
    assignments: z.array(assignmentSchema).max(50).default([]),
  }),
  z.object({
    action: z.literal('update_email'),
    user_id: z.guid(),
    email: z.email().transform((e) => e.toLowerCase().trim()),
  }),
  z.object({
    action: z.literal('delete'),
    user_id: z.guid(),
  }),
])

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) })
  if (req.method !== 'POST') return json(req, { error: 'Método no permitido' }, 405)

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json(req, { error: 'No autenticado' }, 401)

  // Cliente con la identidad del invocador (RLS aplica)
  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  })
  const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

  const { data: userData, error: userError } = await userClient.auth.getUser()
  if (userError || !userData.user) return json(req, { error: 'No autenticado' }, 401)
  const callerId = userData.user.id

  const { data: isAdmin, error: roleError } = await userClient.rpc('is_admin')
  if (roleError || !isAdmin) return json(req, { error: 'Requiere rol de administrador' }, 403)

  let parsed: z.infer<typeof bodySchema>
  try {
    parsed = bodySchema.parse(await req.json())
  } catch (e) {
    const detail = e instanceof z.ZodError ? z.flattenError(e).fieldErrors : undefined
    return json(req, { error: 'Solicitud inválida', detail }, 400)
  }

  try {
    switch (parsed.action) {
      case 'create':
        return json(req, await createUser(userClient, adminClient, parsed), 201)
      case 'update_email':
        await assertNotSuperAdmin(adminClient, parsed.user_id, callerId)
        return json(req, await updateEmail(adminClient, parsed.user_id, parsed.email))
      case 'delete':
        if (parsed.user_id === callerId) return json(req, { error: 'No puedes eliminarte a ti mismo' }, 400)
        await assertNotSuperAdmin(adminClient, parsed.user_id, callerId)
        return json(req, await deleteUser(userClient, adminClient, parsed.user_id))
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Error inesperado'
    const status = e instanceof HttpError ? e.status : 500
    if (status === 500) console.error(e)
    return json(req, { error: status === 500 ? 'Error inesperado' : message }, status)
  }
})

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

async function assertNotSuperAdmin(admin: SupabaseClient, userId: string, callerId: string) {
  const { data } = await admin.from('profiles').select('role').eq('id', userId).maybeSingle()
  if (data?.role === 'super_admin' && userId !== callerId) {
    throw new HttpError(403, 'No se puede modificar al administrador general')
  }
}

async function createUser(
  userClient: SupabaseClient,
  admin: SupabaseClient,
  input: Extract<z.infer<typeof bodySchema>, { action: 'create' }>,
) {
  const { data: created, error } = await admin.auth.admin.createUser({
    email: input.email,
    email_confirm: true,
  })
  if (error || !created.user) {
    const exists = error?.message?.toLowerCase().includes('already')
    throw new HttpError(exists ? 409 : 400, exists ? 'Ya existe un usuario con ese correo' : error?.message ?? 'No se pudo crear')
  }
  const userId = created.user.id

  const { error: profileError } = await userClient.from('profiles').insert({
    id: userId,
    email: input.email,
    full_name: input.full_name ?? null,
    role: input.role,
  })
  if (profileError) {
    await admin.auth.admin.deleteUser(userId) // rollback
    throw new HttpError(400, profileError.message)
  }

  if (input.assignments.length > 0) {
    const { error: assignError } = await userClient
      .from('user_assignments')
      .insert(input.assignments.map((a) => ({ user_id: userId, ward_id: a.ward_id, organization_id: a.organization_id ?? null })))
    if (assignError) {
      await admin.auth.admin.deleteUser(userId) // cascade elimina el perfil
      throw new HttpError(400, assignError.message)
    }
  }
  return { user_id: userId }
}

async function updateEmail(admin: SupabaseClient, userId: string, email: string) {
  const { error } = await admin.auth.admin.updateUserById(userId, { email, email_confirm: true })
  if (error) throw new HttpError(400, error.message)
  return { user_id: userId }
}

async function deleteUser(userClient: SupabaseClient, admin: SupabaseClient, userId: string) {
  // Borrar primero el perfil con el JWT del admin ⇒ auditoría con autor
  const { error: profileError } = await userClient.from('profiles').delete().eq('id', userId)
  if (profileError) throw new HttpError(400, profileError.message)
  const { error } = await admin.auth.admin.deleteUser(userId)
  if (error) throw new HttpError(400, error.message)
  return { user_id: userId }
}

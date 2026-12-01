import type { Enums } from '@/types/database'

export type AppRole = Enums<'app_role'>

export const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: 'Administrador general',
  admin: 'Administrador',
  ward_editor: 'Editor de barrio',
  ward_viewer: 'Lector de barrio',
  org_editor: 'Editor de organización',
}

export const ASSIGNABLE_ROLES: AppRole[] = ['admin', 'ward_editor', 'ward_viewer', 'org_editor']

export const isAdminRole = (role: AppRole | null | undefined): boolean =>
  role === 'super_admin' || role === 'admin'

export const canEditData = (role: AppRole | null | undefined): boolean =>
  !!role && role !== 'ward_viewer'

/** Roles cuyas asignaciones se hacen por barrio (vs. por organización). */
export const roleScope = (role: AppRole): 'all' | 'ward' | 'organization' =>
  isAdminRole(role) ? 'all' : role === 'org_editor' ? 'organization' : 'ward'

/** Los administradores siempre ven gráficos y tableros. */
export const normalizeRoles = (roles: AppRole[]): AppRole[] => [
  ...new Set<AppRole>(['super_admin', 'admin', ...roles]),
]

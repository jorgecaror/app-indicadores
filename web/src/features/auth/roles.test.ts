import { describe, expect, it } from 'vitest'
import { canEditData, isAdminRole, roleScope } from './roles'

describe('roles', () => {
  it('identifica administradores', () => {
    expect(isAdminRole('super_admin')).toBe(true)
    expect(isAdminRole('admin')).toBe(true)
    expect(isAdminRole('ward_editor')).toBe(false)
    expect(isAdminRole(null)).toBe(false)
  })
  it('lector de barrio no edita', () => {
    expect(canEditData('ward_viewer')).toBe(false)
    expect(canEditData('org_editor')).toBe(true)
  })
  it('alcance de asignaciones por rol', () => {
    expect(roleScope('admin')).toBe('all')
    expect(roleScope('ward_viewer')).toBe('ward')
    expect(roleScope('org_editor')).toBe('organization')
  })
})

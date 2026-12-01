import { Checkbox } from '@/components/ui'
import { ROLE_LABELS, type AppRole } from '../../auth/roles'

const ROLES = Object.keys(ROLE_LABELS) as AppRole[]

/** Selección de roles que pueden ver un gráfico/tablero (los administradores siempre ven todo). */
export function RolesPicker({
  value,
  onChange,
}: {
  value: AppRole[]
  onChange: (v: AppRole[]) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-700">Visible para</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {ROLES.map((r) => (
          <Checkbox
            key={r}
            label={ROLE_LABELS[r]}
            checked={value.includes(r) || r === 'super_admin' || r === 'admin'}
            disabled={r === 'super_admin' || r === 'admin'}
            onChange={(e) =>
              onChange(
                e.target.checked ? [...new Set([...value, r])] : value.filter((x) => x !== r),
              )
            }
          />
        ))}
      </div>
    </fieldset>
  )
}

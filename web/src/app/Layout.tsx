import { clsx } from 'clsx'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { ROLE_LABELS } from '@/features/auth/roles'
import { useSettings } from '@/features/catalog/hooks'

interface NavItem {
  to: string
  label: string
  end?: boolean
}

const MAIN_NAV: NavItem[] = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/ingreso', label: 'Ingreso de datos' },
  { to: '/informes', label: 'Informes' },
]

const ADMIN_NAV: NavItem[] = [
  { to: '/admin/usuarios', label: 'Usuarios' },
  { to: '/admin/estructura', label: 'Barrios y organizaciones' },
  { to: '/admin/indicadores', label: 'Indicadores' },
  { to: '/admin/metas', label: 'Metas' },
  { to: '/admin/graficos', label: 'Gráficos' },
  { to: '/admin/tableros', label: 'Tableros' },
  { to: '/admin/auditoria', label: 'Auditoría' },
  { to: '/admin/configuracion', label: 'Configuración' },
]

function NavGroup({
  title,
  items,
  onNavigate,
}: {
  title?: string
  items: NavItem[]
  onNavigate: () => void
}) {
  return (
    <div className="space-y-1">
      {title && (
        <p className="px-3 pt-4 pb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">
          {title}
        </p>
      )}
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            clsx(
              'block rounded-md px-3 py-2 text-sm font-medium',
              isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100',
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </div>
  )
}

export function Layout() {
  const { profile, isAdmin, signOut } = useAuth()
  const { data: settings } = useSettings()
  const [open, setOpen] = useState(false)

  const sidebar = (
    <nav className="flex h-full flex-col gap-2 p-3" aria-label="Navegación principal">
      <div className="px-3 py-2">
        <p className="text-base font-semibold text-slate-900">Indicadores</p>
        <p className="text-xs text-slate-500">{settings?.stake_display_name}</p>
      </div>
      <NavGroup items={MAIN_NAV} onNavigate={() => setOpen(false)} />
      {isAdmin && (
        <NavGroup title="Administración" items={ADMIN_NAV} onNavigate={() => setOpen(false)} />
      )}
      <div className="mt-auto border-t border-slate-200 px-3 pt-3">
        <p className="truncate text-sm font-medium text-slate-800">
          {profile?.full_name || profile?.email}
        </p>
        <p className="text-xs text-slate-500">{profile && ROLE_LABELS[profile.role]}</p>
        <button
          type="button"
          onClick={signOut}
          className="text-brand-600 mt-2 text-sm hover:underline"
        >
          Cerrar sesión
        </button>
      </div>
    </nav>
  )

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded p-1 text-slate-600"
            aria-label="Abrir menú"
          >
            ☰
          </button>
          <span className="font-semibold">Indicadores</span>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

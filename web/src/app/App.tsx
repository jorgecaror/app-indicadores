import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Loading } from '@/components/ui'
import { AuthCallbackPage } from '@/features/auth/AuthCallbackPage'
import { AuthProvider } from '@/features/auth/AuthProvider'
import { LoginPage } from '@/features/auth/LoginPage'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { Layout } from './Layout'

// Carga diferida por ruta: gráficos y Excel solo se descargan cuando se usan
const HomePage = lazy(() => import('@/features/dashboards/HomePage'))
const DataEntryPage = lazy(() => import('@/features/data-entry/DataEntryPage'))
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage'))
const UsersPage = lazy(() => import('@/features/admin/users/UsersPage'))
const StructurePage = lazy(() => import('@/features/admin/structure/StructurePage'))
const IndicatorsPage = lazy(() => import('@/features/admin/indicators/IndicatorsPage'))
const TargetsPage = lazy(() => import('@/features/admin/indicators/TargetsPage'))
const ChartsPage = lazy(() => import('@/features/admin/charts/ChartsPage'))
const DashboardsAdminPage = lazy(() => import('@/features/admin/charts/DashboardsAdminPage'))
const AuditPage = lazy(() => import('@/features/admin/audit/AuditPage'))
const SettingsPage = lazy(() => import('@/features/admin/settings/SettingsPage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route
                element={
                  <RequireAuth>
                    <Layout />
                  </RequireAuth>
                }
              >
                <Route index element={<HomePage />} />
                <Route path="ingreso" element={<DataEntryPage />} />
                <Route path="informes" element={<ReportsPage />} />
                <Route path="admin" element={<Navigate to="/admin/usuarios" replace />} />
                <Route
                  path="admin/usuarios"
                  element={
                    <RequireAuth admin>
                      <UsersPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="admin/estructura"
                  element={
                    <RequireAuth admin>
                      <StructurePage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="admin/indicadores"
                  element={
                    <RequireAuth admin>
                      <IndicatorsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="admin/metas"
                  element={
                    <RequireAuth admin>
                      <TargetsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="admin/graficos"
                  element={
                    <RequireAuth admin>
                      <ChartsPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="admin/tableros"
                  element={
                    <RequireAuth admin>
                      <DashboardsAdminPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="admin/auditoria"
                  element={
                    <RequireAuth admin>
                      <AuditPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="admin/configuracion"
                  element={
                    <RequireAuth admin>
                      <SettingsPage />
                    </RequireAuth>
                  }
                />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}

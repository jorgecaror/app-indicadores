-- =============================================================================
-- Permisos explícitos sobre tablas para la Data API.
-- Los proyectos nuevos de Supabase no otorgan acceso automático a las tablas de
-- public (el entorno local sí), por lo que la app fallaba en producción con
-- "permission denied". Los GRANT habilitan el acceso; RLS sigue filtrando las filas.
-- =============================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'stake', 'wards', 'organization_types', 'organizations', 'indicator_categories', 'indicators',
    'indicator_organization_types', 'indicator_values', 'indicator_targets', 'profiles',
    'user_assignments', 'chart_definitions', 'dashboards', 'dashboard_items', 'app_settings'
  ] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end;
$$;

-- Auditoría: solo lectura vía API (la escritura la hace el trigger security definer)
grant select on public.audit_log to authenticated;
grant all on public.audit_log to service_role;

-- anon nunca accede a tablas
revoke all on all tables in schema public from anon;

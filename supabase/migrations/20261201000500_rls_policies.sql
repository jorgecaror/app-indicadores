-- =============================================================================
-- Row Level Security. Matriz de permisos en docs/security.md.
-- Toda tabla de public tiene RLS habilitado; el rol anon no tiene acceso.
-- =============================================================================

do $$
declare
  t text;
begin
  foreach t in array array[
    'stake', 'wards', 'organization_types', 'organizations', 'indicator_categories', 'indicators',
    'indicator_organization_types', 'indicator_values', 'indicator_targets', 'profiles',
    'user_assignments', 'chart_definitions', 'dashboards', 'dashboard_items', 'app_settings', 'audit_log'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end;
$$;

-- La auditoría es de solo lectura para todos los usuarios de la API
revoke insert, update, delete, truncate on public.audit_log from authenticated;

-- ---------------------------------------------------------------------------
-- Catálogos legibles por cualquier usuario activo; escritura solo admin
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'stake', 'organization_types', 'indicator_categories', 'indicators',
    'indicator_organization_types', 'app_settings'
  ] loop
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select public.auth_role()) is not null)',
      t || '_select', t
    );
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
      t || '_admin_write', t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Estructura: cada usuario ve sus barrios/organizaciones asignados
-- ---------------------------------------------------------------------------
create policy wards_select on public.wards for select to authenticated
using (
  (select public.is_admin())
  or exists (
    select 1 from public.user_assignments ua
    where ua.user_id = (select auth.uid()) and ua.ward_id = wards.id
  )
);
create policy wards_admin_write on public.wards for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

create policy organizations_select on public.organizations for select to authenticated
using (public.can_read_unit(ward_id, id));
create policy organizations_admin_write on public.organizations for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Valores: lectura/escritura según unidad
-- ---------------------------------------------------------------------------
create policy indicator_values_select on public.indicator_values for select to authenticated
using (public.can_read_unit(ward_id, organization_id));
create policy indicator_values_insert on public.indicator_values for insert to authenticated
with check (public.can_write_unit(ward_id, organization_id));
create policy indicator_values_update on public.indicator_values for update to authenticated
using (public.can_write_unit(ward_id, organization_id))
with check (public.can_write_unit(ward_id, organization_id));
create policy indicator_values_delete on public.indicator_values for delete to authenticated
using (public.can_write_unit(ward_id, organization_id));

-- Metas: lectura según unidad, escritura solo admin
create policy indicator_targets_select on public.indicator_targets for select to authenticated
using (public.can_read_unit(ward_id, organization_id));
create policy indicator_targets_admin_write on public.indicator_targets for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Perfiles y asignaciones (protecciones adicionales en trigger protect_profiles)
-- ---------------------------------------------------------------------------
create policy profiles_select on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_insert on public.profiles for insert to authenticated
with check ((select public.is_admin()));
create policy profiles_update on public.profiles for update to authenticated
using (id = (select auth.uid()) or (select public.is_admin()))
with check (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_delete on public.profiles for delete to authenticated
using ((select public.is_admin()));

create policy user_assignments_select on public.user_assignments for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy user_assignments_admin_write on public.user_assignments for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Gráficos y tableros: visibles según rol
-- ---------------------------------------------------------------------------
create policy chart_definitions_select on public.chart_definitions for select to authenticated
using ((select public.is_admin()) or (select public.auth_role()) = any (visible_to_roles));
create policy chart_definitions_admin_write on public.chart_definitions for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

create policy dashboards_select on public.dashboards for select to authenticated
using ((select public.is_admin()) or (select public.auth_role()) = any (visible_to_roles));
create policy dashboards_admin_write on public.dashboards for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

create policy dashboard_items_select on public.dashboard_items for select to authenticated
using (exists (select 1 from public.dashboards d where d.id = dashboard_items.dashboard_id));
create policy dashboard_items_admin_write on public.dashboard_items for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Auditoría: solo administradores leen
-- ---------------------------------------------------------------------------
create policy audit_log_select on public.audit_log for select to authenticated
using ((select public.is_admin()));

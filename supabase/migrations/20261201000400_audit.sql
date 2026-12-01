-- =============================================================================
-- Auditoría genérica (ADR-0008)
-- =============================================================================

create function public.audit_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_row jsonb;
  v_changed text[];
  v_uid uuid := (select auth.uid());
  v_email text;
begin
  if tg_op in ('UPDATE', 'DELETE') then v_old := to_jsonb(old); end if;
  if tg_op in ('INSERT', 'UPDATE') then v_new := to_jsonb(new); end if;

  if tg_op = 'UPDATE' then
    select array_agg(k order by k) into v_changed
    from jsonb_object_keys(v_new) k
    where k not in ('updated_at', 'updated_by')
      and (v_new -> k) is distinct from (v_old -> k);
    -- Sin cambios reales: no registrar
    if v_changed is null then
      return null;
    end if;
  end if;

  v_row := coalesce(v_new, v_old);
  v_email := coalesce(
    (select auth.jwt()) ->> 'email',
    (select p.email from public.profiles p where p.id = v_uid)
  );

  insert into public.audit_log (table_name, record_id, action, old_data, new_data, changed_fields, changed_by, changed_by_email)
  values (
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'key', (v_row ->> 'indicator_id') || ':' || (v_row ->> 'organization_type_id')),
    tg_op,
    v_old,
    v_new,
    v_changed,
    v_uid,
    v_email
  );
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'stake', 'wards', 'organization_types', 'organizations', 'indicator_categories', 'indicators',
    'indicator_organization_types', 'indicator_values', 'indicator_targets', 'profiles',
    'user_assignments', 'chart_definitions', 'dashboards', 'dashboard_items', 'app_settings'
  ] loop
    execute format(
      'create trigger audit after insert or update or delete on public.%I for each row execute function public.audit_trigger()',
      t
    );
  end loop;
end;
$$;

revoke execute on function public.audit_trigger() from public, anon, authenticated;

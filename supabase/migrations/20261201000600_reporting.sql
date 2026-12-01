-- =============================================================================
-- Informes: series agregadas por periodo y unidad (ADR-0003).
-- security invoker ⇒ RLS de indicator_values / indicator_targets se aplica.
-- =============================================================================

-- Convierte un arreglo JSON de uuids en uuid[]; null o vacío ⇒ null (= sin filtro)
create function public.jsonb_to_uuid_array(p_value jsonb)
returns uuid[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when p_value is null or jsonb_typeof(p_value) <> 'array' or jsonb_array_length(p_value) = 0 then null
    else (select array_agg(e::uuid) from jsonb_array_elements_text(p_value) e)
  end;
$$;

/*
  p_filters:
  {
    "indicator_ids": [uuid],          -- opcional
    "category_ids": [uuid],           -- opcional
    "ward_ids": [uuid],               -- opcional
    "organization_ids": [uuid],       -- opcional
    "organization_type_ids": [uuid],  -- opcional
    "frequency": "monthly",           -- opcional; si es menor a la del indicador se usa la del indicador
    "date_from": "2026-01-01",        -- opcional
    "date_to": "2026-12-31",          -- opcional
    "group_by": "ward",               -- stake | ward | organization (por defecto ward)
    "include_targets": true           -- opcional
  }
*/
create function public.get_indicator_series(p_filters jsonb default '{}'::jsonb)
returns table (
  indicator_id uuid,
  frequency public.period_frequency,
  period_start date,
  period_end date,
  ward_id uuid,
  organization_id uuid,
  value numeric,
  value_count integer,
  target numeric
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_indicator_ids uuid[] := public.jsonb_to_uuid_array(p_filters -> 'indicator_ids');
  v_category_ids uuid[] := public.jsonb_to_uuid_array(p_filters -> 'category_ids');
  v_ward_ids uuid[] := public.jsonb_to_uuid_array(p_filters -> 'ward_ids');
  v_org_ids uuid[] := public.jsonb_to_uuid_array(p_filters -> 'organization_ids');
  v_org_type_ids uuid[] := public.jsonb_to_uuid_array(p_filters -> 'organization_type_ids');
  v_frequency public.period_frequency := nullif(p_filters ->> 'frequency', '')::public.period_frequency;
  v_date_from date := nullif(p_filters ->> 'date_from', '')::date;
  v_date_to date := nullif(p_filters ->> 'date_to', '')::date;
  v_group_by text := coalesce(nullif(p_filters ->> 'group_by', ''), 'ward');
  v_include_targets boolean := coalesce((p_filters ->> 'include_targets')::boolean, false);
begin
  if v_group_by not in ('stake', 'ward', 'organization') then
    raise exception 'group_by inválido: %', v_group_by using errcode = '22023';
  end if;
  if v_date_from is not null and v_date_to is not null and v_date_from > v_date_to then
    raise exception 'date_from debe ser anterior a date_to' using errcode = '22023';
  end if;

  return query
  with ind as (
    select
      i.id,
      i.aggregation,
      case
        when v_frequency is not null and public.frequency_rank(v_frequency) > public.frequency_rank(i.frequency)
          then v_frequency
        else i.frequency
      end as eff_frequency
    from public.indicators i
    where (v_indicator_ids is null or i.id = any (v_indicator_ids))
      and (v_category_ids is null or i.category_id = any (v_category_ids))
  ),
  vals as (
    select
      v.indicator_id,
      ind.aggregation,
      ind.eff_frequency,
      public.period_start(v.period_start, ind.eff_frequency) as bucket,
      v.period_start as raw_period,
      v.ward_id,
      v.organization_id,
      case when v_group_by = 'stake' then null else v.ward_id end as g_ward,
      case when v_group_by = 'organization' then v.organization_id end as g_org,
      coalesce(v.value_numeric, case when v.value_boolean then 1 else 0 end) as num
    from public.indicator_values v
    join ind on ind.id = v.indicator_id
    left join public.organizations o on o.id = v.organization_id
    where (v_date_from is null or v.period_start >= public.period_start(v_date_from, ind.eff_frequency))
      and (v_date_to is null or v.period_start <= v_date_to)
      and (v_ward_ids is null or v.ward_id = any (v_ward_ids))
      and (v_org_ids is null or v.organization_id = any (v_org_ids))
      and (v_org_type_ids is null or o.organization_type_id = any (v_org_type_ids))
  ),
  ranked as (
    select
      vals.*,
      row_number() over (
        partition by vals.indicator_id, vals.bucket, vals.ward_id, vals.organization_id
        order by vals.raw_period desc
      ) as rn
    from vals
  ),
  agg as (
    select
      r.indicator_id,
      r.eff_frequency,
      r.bucket,
      r.g_ward,
      r.g_org,
      case min(r.aggregation::text)
        when 'sum' then sum(r.num)
        when 'avg' then avg(r.num)
        when 'max' then max(r.num)
        when 'min' then min(r.num)
        when 'count_true' then sum(r.num)
        when 'pct_true' then round(100 * avg(r.num), 2)
        -- 'last': último valor de cada unidad dentro del periodo, sumado entre unidades
        when 'last' then sum(r.num)
      end as value,
      count(*)::integer as value_count
    from ranked r
    where r.aggregation <> 'last' or r.rn = 1
    group by r.indicator_id, r.eff_frequency, r.bucket, r.g_ward, r.g_org
  )
  select
    a.indicator_id,
    a.eff_frequency,
    a.bucket,
    public.period_end(a.bucket, a.eff_frequency),
    a.g_ward,
    a.g_org,
    a.value,
    a.value_count,
    case when v_include_targets then (
      select t.target_value
      from public.indicator_targets t
      where t.indicator_id = a.indicator_id
        and t.frequency = a.eff_frequency
        and t.period_start = a.bucket
        and t.ward_id is not distinct from a.g_ward
        and t.organization_id is not distinct from a.g_org
    ) end
  from agg a
  order by a.indicator_id, a.bucket, a.g_ward nulls first, a.g_org nulls first;
end;
$$;

revoke execute on function public.get_indicator_series(jsonb) from public, anon;
grant execute on function public.get_indicator_series(jsonb) to authenticated;

-- Grants para service_role sobre helpers (Edge Functions / scripts)
grant execute on function public.auth_role(), public.is_admin(), public.is_super_admin(),
  public.can_read_unit(uuid, uuid), public.can_write_unit(uuid, uuid), public.week_start_dow(),
  public.get_indicator_series(jsonb) to service_role;

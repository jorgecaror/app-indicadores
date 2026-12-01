-- =============================================================================
-- Periodos (ADR-0003) y validación/normalización de valores y metas.
-- =============================================================================

-- Orden de frecuencias: weekly(1) < monthly(2) < quarterly(3) < semiannual(4) < annual(5)
create function public.frequency_rank(p_frequency public.period_frequency)
returns integer
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case p_frequency
    when 'weekly' then 1
    when 'monthly' then 2
    when 'quarterly' then 3
    when 'semiannual' then 4
    when 'annual' then 5
  end;
$$;

-- Día de inicio de semana configurado (0 = domingo ... 6 = sábado). Por defecto domingo.
create function public.week_start_dow()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select (s.value #>> '{}')::integer from public.app_settings s where s.key = 'week_start'),
    0
  );
$$;

-- Fecha de inicio del periodo que contiene p_date para la frecuencia dada
create function public.period_start(p_date date, p_frequency public.period_frequency)
returns date
language sql
stable
parallel safe
set search_path = ''
as $$
  select case p_frequency
    when 'weekly' then p_date - ((extract(dow from p_date)::integer - public.week_start_dow() + 7) % 7)
    when 'monthly' then date_trunc('month', p_date)::date
    when 'quarterly' then date_trunc('quarter', p_date)::date
    when 'semiannual' then make_date(extract(year from p_date)::integer, case when extract(month from p_date) <= 6 then 1 else 7 end, 1)
    when 'annual' then date_trunc('year', p_date)::date
  end;
$$;

-- Fecha de término (inclusive) del periodo que inicia en p_start
create function public.period_end(p_start date, p_frequency public.period_frequency)
returns date
language sql
immutable
parallel safe
set search_path = ''
as $$
  select (case p_frequency
    when 'weekly' then p_start + 7
    when 'monthly' then (p_start + interval '1 month')::date
    when 'quarterly' then (p_start + interval '3 months')::date
    when 'semiannual' then (p_start + interval '6 months')::date
    when 'annual' then (p_start + interval '1 year')::date
  end) - 1;
$$;

-- ---------------------------------------------------------------------------
-- Validación de valores
-- ---------------------------------------------------------------------------
create function public.indicator_values_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ind public.indicators%rowtype;
  v_org public.organizations%rowtype;
begin
  select * into v_ind from public.indicators where id = new.indicator_id;
  if not found then
    raise exception 'Indicador inexistente' using errcode = '23503';
  end if;

  -- Unidad según nivel de captura
  case v_ind.capture_level
    when 'organization' then
      if new.organization_id is null then
        raise exception 'El indicador "%" se registra por organización', v_ind.name using errcode = '23514';
      end if;
      select * into v_org from public.organizations where id = new.organization_id;
      new.ward_id := v_org.ward_id;
      if exists (select 1 from public.indicator_organization_types where indicator_id = v_ind.id)
         and not exists (
           select 1 from public.indicator_organization_types
           where indicator_id = v_ind.id and organization_type_id = v_org.organization_type_id
         ) then
        raise exception 'El indicador "%" no aplica a este tipo de organización', v_ind.name using errcode = '23514';
      end if;
    when 'ward' then
      if new.ward_id is null or new.organization_id is not null then
        raise exception 'El indicador "%" se registra por barrio', v_ind.name using errcode = '23514';
      end if;
    when 'stake' then
      if new.ward_id is not null or new.organization_id is not null then
        raise exception 'El indicador "%" se registra a nivel de estaca', v_ind.name using errcode = '23514';
      end if;
  end case;

  -- Tipo de valor
  if v_ind.value_type = 'number' then
    if new.value_numeric is null or new.value_boolean is not null then
      raise exception 'El indicador "%" requiere un valor numérico', v_ind.name using errcode = '23514';
    end if;
    new.value_numeric := round(new.value_numeric, v_ind.decimals);
    if v_ind.min_value is not null and new.value_numeric < v_ind.min_value then
      raise exception 'El valor % es menor al mínimo permitido (%)', new.value_numeric, v_ind.min_value using errcode = '23514';
    end if;
    if v_ind.max_value is not null and new.value_numeric > v_ind.max_value then
      raise exception 'El valor % es mayor al máximo permitido (%)', new.value_numeric, v_ind.max_value using errcode = '23514';
    end if;
  else
    if new.value_boolean is null or new.value_numeric is not null then
      raise exception 'El indicador "%" requiere un valor Sí/No', v_ind.name using errcode = '23514';
    end if;
  end if;

  new.period_start := public.period_start(new.period_start, v_ind.frequency);

  -- Trazabilidad
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

create trigger indicator_values_prepare
before insert or update on public.indicator_values
for each row execute function public.indicator_values_prepare();

-- ---------------------------------------------------------------------------
-- Validación de metas
-- ---------------------------------------------------------------------------
create function public.indicator_targets_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ind public.indicators%rowtype;
begin
  select * into v_ind from public.indicators where id = new.indicator_id;
  if public.frequency_rank(new.frequency) < public.frequency_rank(v_ind.frequency) then
    raise exception 'La frecuencia de la meta no puede ser menor a la del indicador' using errcode = '23514';
  end if;
  if new.organization_id is not null then
    select o.ward_id into new.ward_id from public.organizations o where o.id = new.organization_id;
    if v_ind.capture_level <> 'organization' then
      raise exception 'Solo indicadores por organización admiten metas por organización' using errcode = '23514';
    end if;
  end if;
  if new.ward_id is not null and v_ind.capture_level = 'stake' then
    raise exception 'Indicadores de estaca solo admiten metas de estaca' using errcode = '23514';
  end if;
  new.period_start := public.period_start(new.period_start, new.frequency);
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
  else
    new.created_by := old.created_by;
  end if;
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

create trigger indicator_targets_prepare
before insert or update on public.indicator_targets
for each row execute function public.indicator_targets_prepare();

-- ---------------------------------------------------------------------------
-- No permitir cambiar la naturaleza de un indicador con datos (ADR-0003)
-- ---------------------------------------------------------------------------
create function public.indicators_protect_definition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.frequency, new.capture_level, new.value_type) is distinct from (old.frequency, old.capture_level, old.value_type)
     and exists (select 1 from public.indicator_values where indicator_id = old.id) then
    raise exception 'No se puede cambiar frecuencia, nivel o tipo de un indicador con datos registrados; cree uno nuevo'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger indicators_protect_definition
before update on public.indicators
for each row execute function public.indicators_protect_definition();

revoke execute on function public.week_start_dow() from public, anon;
grant execute on function public.week_start_dow() to authenticated;

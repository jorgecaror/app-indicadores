-- =============================================================================
-- Esquema base: tipos, estructura organizacional, indicadores, valores, metas,
-- usuarios, informes, configuración y auditoría.
-- Ver docs/data-model.md
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tipos enumerados
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('super_admin', 'admin', 'ward_editor', 'ward_viewer', 'org_editor');
create type public.period_frequency as enum ('weekly', 'monthly', 'quarterly', 'semiannual', 'annual');
create type public.capture_level as enum ('organization', 'ward', 'stake');
create type public.value_type as enum ('number', 'boolean');
create type public.aggregation_method as enum ('sum', 'avg', 'last', 'max', 'min', 'count_true', 'pct_true');
create type public.chart_type as enum ('bar', 'line', 'area', 'pie', 'stacked_bar', 'combo_target', 'heatmap', 'table');

-- ---------------------------------------------------------------------------
-- Utilidad: updated_at automático
-- ---------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Estructura organizacional
-- ---------------------------------------------------------------------------
create table public.stake (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 150),
  -- Garantiza una sola fila (ADR-0001)
  singleton boolean not null default true unique check (singleton),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.stake is 'Estaca. Siempre una sola fila.';

create table public.wards (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 150),
  code text unique check (code is null or length(code) <= 30),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.wards is 'Barrios de la estaca.';

create table public.organization_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 150),
  description text,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.organization_types is 'Catálogo parametrizable de tipos de organización/clase.';

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  ward_id uuid not null references public.wards (id) on delete restrict,
  organization_type_id uuid not null references public.organization_types (id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 150),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ward_id, name)
);
create index organizations_ward_id_idx on public.organizations (ward_id);
create index organizations_type_id_idx on public.organizations (organization_type_id);
comment on table public.organizations is 'Organizaciones o clases dentro de un barrio.';

-- ---------------------------------------------------------------------------
-- Indicadores
-- ---------------------------------------------------------------------------
create table public.indicator_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 150),
  description text,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.indicators (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Za-z0-9_-]{1,40}$'),
  name text not null check (length(trim(name)) between 1 and 200),
  description text,
  category_id uuid references public.indicator_categories (id) on delete set null,
  value_type public.value_type not null default 'number',
  unit text check (unit is null or length(unit) <= 30),
  decimals smallint not null default 0 check (decimals between 0 and 6),
  min_value numeric,
  max_value numeric,
  frequency public.period_frequency not null,
  capture_level public.capture_level not null default 'organization',
  aggregation public.aggregation_method not null default 'sum',
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint indicators_range_chk check (min_value is null or max_value is null or min_value <= max_value),
  constraint indicators_aggregation_chk check (
    (value_type = 'number' and aggregation in ('sum', 'avg', 'last', 'max', 'min'))
    or (value_type = 'boolean' and aggregation in ('count_true', 'pct_true', 'last'))
  )
);
create index indicators_category_id_idx on public.indicators (category_id);

create table public.indicator_organization_types (
  indicator_id uuid not null references public.indicators (id) on delete cascade,
  organization_type_id uuid not null references public.organization_types (id) on delete cascade,
  primary key (indicator_id, organization_type_id)
);
create index indicator_org_types_type_idx on public.indicator_organization_types (organization_type_id);
comment on table public.indicator_organization_types is
  'Tipos de organización a los que aplica un indicador de nivel organization. Sin filas = aplica a todos.';

-- ---------------------------------------------------------------------------
-- Valores y metas
-- ---------------------------------------------------------------------------
create table public.indicator_values (
  id uuid primary key default gen_random_uuid(),
  indicator_id uuid not null references public.indicators (id) on delete restrict,
  ward_id uuid references public.wards (id) on delete restrict,
  organization_id uuid references public.organizations (id) on delete restrict,
  period_start date not null,
  value_numeric numeric,
  value_boolean boolean,
  notes text check (notes is null or length(notes) <= 1000),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  updated_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint indicator_values_one_value_chk check (num_nonnulls(value_numeric, value_boolean) = 1),
  constraint indicator_values_unit_chk check (organization_id is null or ward_id is not null),
  constraint indicator_values_unique unique nulls not distinct (indicator_id, ward_id, organization_id, period_start)
);
create index indicator_values_ward_idx on public.indicator_values (ward_id);
create index indicator_values_org_idx on public.indicator_values (organization_id);
create index indicator_values_period_idx on public.indicator_values (indicator_id, period_start);

create table public.indicator_targets (
  id uuid primary key default gen_random_uuid(),
  indicator_id uuid not null references public.indicators (id) on delete cascade,
  ward_id uuid references public.wards (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  frequency public.period_frequency not null,
  period_start date not null,
  target_value numeric not null,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  updated_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint indicator_targets_unit_chk check (organization_id is null or ward_id is not null),
  constraint indicator_targets_unique unique nulls not distinct (indicator_id, ward_id, organization_id, frequency, period_start)
);
create index indicator_targets_lookup_idx on public.indicator_targets (indicator_id, frequency, period_start);

-- ---------------------------------------------------------------------------
-- Usuarios
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  full_name text check (full_name is null or length(full_name) <= 150),
  role public.app_role not null default 'ward_viewer',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Un único administrador general
create unique index profiles_single_super_admin_idx on public.profiles (role) where role = 'super_admin';

create table public.user_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  ward_id uuid not null references public.wards (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint user_assignments_unique unique nulls not distinct (user_id, ward_id, organization_id)
);
create index user_assignments_user_idx on public.user_assignments (user_id);
create index user_assignments_org_idx on public.user_assignments (organization_id);

-- ---------------------------------------------------------------------------
-- Informes, tableros y configuración
-- ---------------------------------------------------------------------------
create table public.chart_definitions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 150),
  description text,
  chart_type public.chart_type not null default 'bar',
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  visible_to_roles public.app_role[] not null default '{super_admin,admin}',
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.dashboards (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 150),
  description text,
  visible_to_roles public.app_role[] not null default '{super_admin,admin}',
  is_default boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index dashboards_single_default_idx on public.dashboards (is_default) where is_default;

create table public.dashboard_items (
  id uuid primary key default gen_random_uuid(),
  dashboard_id uuid not null references public.dashboards (id) on delete cascade,
  chart_id uuid not null references public.chart_definitions (id) on delete cascade,
  position integer not null default 0,
  col_span smallint not null default 6 check (col_span between 1 and 12),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dashboard_items_dashboard_idx on public.dashboard_items (dashboard_id, position);
create index dashboard_items_chart_idx on public.dashboard_items (chart_id);

create table public.app_settings (
  key text primary key check (key ~ '^[a-z0-9_]{1,60}$'),
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Auditoría (ADR-0008)
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id text,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb,
  changed_fields text[],
  changed_by uuid,
  changed_by_email text,
  changed_at timestamptz not null default now()
);
create index audit_log_changed_at_idx on public.audit_log (changed_at desc);
create index audit_log_record_idx on public.audit_log (table_name, record_id);
create index audit_log_changed_by_idx on public.audit_log (changed_by);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'stake', 'wards', 'organization_types', 'organizations', 'indicator_categories', 'indicators',
    'indicator_values', 'indicator_targets', 'profiles', 'chart_definitions', 'dashboards',
    'dashboard_items', 'app_settings'
  ] loop
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      t
    );
  end loop;
end;
$$;

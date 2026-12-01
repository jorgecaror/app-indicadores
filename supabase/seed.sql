-- =============================================================================
-- Datos de ejemplo para DESARROLLO LOCAL (supabase db reset).
-- NO se ejecuta en producción. Usuarios ficticios con dominio example.com.
-- Login local: http://localhost:5173 → correo → ver el código en Mailpit (http://127.0.0.1:54324)
-- =============================================================================

insert into public.stake (name) values ('Estaca de Ejemplo');

insert into public.app_settings (key, value, description) values
  ('week_start', '0', 'Día de inicio de semana (0 = domingo ... 6 = sábado)'),
  ('timezone', '"America/Santiago"', 'Zona horaria para mostrar fechas'),
  ('stake_display_name', '"Estaca de Ejemplo"', 'Nombre visible en la aplicación');

insert into public.organization_types (id, name, sort_order) values
  ('10000000-0000-0000-0000-000000000001', 'Cuórum de Élderes', 1),
  ('10000000-0000-0000-0000-000000000002', 'Sociedad de Socorro', 2),
  ('10000000-0000-0000-0000-000000000003', 'Hombres Jóvenes', 3),
  ('10000000-0000-0000-0000-000000000004', 'Mujeres Jóvenes', 4),
  ('10000000-0000-0000-0000-000000000005', 'Primaria', 5),
  ('10000000-0000-0000-0000-000000000006', 'Escuela Dominical', 6);

insert into public.wards (id, name, code, sort_order) values
  ('20000000-0000-0000-0000-000000000001', 'Barrio Norte', 'NOR', 1),
  ('20000000-0000-0000-0000-000000000002', 'Barrio Sur', 'SUR', 2),
  ('20000000-0000-0000-0000-000000000003', 'Barrio Centro', 'CEN', 3);

-- Cada barrio con todas las organizaciones
insert into public.organizations (ward_id, organization_type_id, name, sort_order)
select w.id, t.id, t.name, t.sort_order
from public.wards w cross join public.organization_types t;

insert into public.indicator_categories (id, name, sort_order) values
  ('30000000-0000-0000-0000-000000000001', 'Asistencia', 1),
  ('30000000-0000-0000-0000-000000000002', 'Ministración', 2),
  ('30000000-0000-0000-0000-000000000003', 'Templo y obra misional', 3);

insert into public.indicators (id, code, name, category_id, value_type, unit, frequency, capture_level, aggregation, min_value, sort_order) values
  ('40000000-0000-0000-0000-000000000001', 'ASIS_CLASE', 'Asistencia a clase', '30000000-0000-0000-0000-000000000001', 'number', 'personas', 'weekly', 'organization', 'avg', 0, 1),
  ('40000000-0000-0000-0000-000000000002', 'ASIS_SACR', 'Asistencia reunión sacramental', '30000000-0000-0000-0000-000000000001', 'number', 'personas', 'weekly', 'ward', 'avg', 0, 2),
  ('40000000-0000-0000-0000-000000000003', 'ENTREV_MIN', 'Entrevistas de ministración', '30000000-0000-0000-0000-000000000002', 'number', 'entrevistas', 'monthly', 'organization', 'sum', 0, 3),
  ('40000000-0000-0000-0000-000000000004', 'CONSEJO_REAL', 'Consejo de barrio realizado', '30000000-0000-0000-0000-000000000002', 'boolean', null, 'weekly', 'ward', 'pct_true', null, 4),
  ('40000000-0000-0000-0000-000000000005', 'RECOM_TEMPLO', 'Miembros con recomendación vigente', '30000000-0000-0000-0000-000000000003', 'number', 'personas', 'quarterly', 'ward', 'last', 0, 5),
  ('40000000-0000-0000-0000-000000000006', 'BAUTISMOS', 'Bautismos de conversos', '30000000-0000-0000-0000-000000000003', 'number', 'personas', 'monthly', 'stake', 'sum', 0, 6);

-- Ministración aplica solo a Cuórum de Élderes y Sociedad de Socorro
insert into public.indicator_organization_types (indicator_id, organization_type_id) values
  ('40000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001'),
  ('40000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002');

-- ---------------------------------------------------------------------------
-- Usuarios locales de prueba
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, '', now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('50000000-0000-0000-0000-000000000001'::uuid, 'superadmin@example.com'),
  ('50000000-0000-0000-0000-000000000002'::uuid, 'admin@example.com'),
  ('50000000-0000-0000-0000-000000000003'::uuid, 'editor.norte@example.com'),
  ('50000000-0000-0000-0000-000000000004'::uuid, 'lector.norte@example.com'),
  ('50000000-0000-0000-0000-000000000005'::uuid, 'primaria.sur@example.com')
) as u (id, email);

insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at, last_sign_in_at)
select gen_random_uuid(), u.id, u.id::text, 'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), now(), now(), now()
from auth.users u
where u.email like '%@example.com';

insert into public.profiles (id, email, full_name, role) values
  ('50000000-0000-0000-0000-000000000001', 'superadmin@example.com', 'Administrador General', 'super_admin'),
  ('50000000-0000-0000-0000-000000000002', 'admin@example.com', 'Administrador Estaca', 'admin'),
  ('50000000-0000-0000-0000-000000000003', 'editor.norte@example.com', 'Editor Barrio Norte', 'ward_editor'),
  ('50000000-0000-0000-0000-000000000004', 'lector.norte@example.com', 'Lector Barrio Norte', 'ward_viewer'),
  ('50000000-0000-0000-0000-000000000005', 'primaria.sur@example.com', 'Primaria Barrio Sur', 'org_editor');

insert into public.user_assignments (user_id, ward_id, organization_id) values
  ('50000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', null),
  ('50000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', null),
  ('50000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000002',
    (select id from public.organizations
     where ward_id = '20000000-0000-0000-0000-000000000002'
       and organization_type_id = '10000000-0000-0000-0000-000000000005'));

-- ---------------------------------------------------------------------------
-- Valores de ejemplo: últimas 16 semanas / 6 meses / 4 trimestres
-- ---------------------------------------------------------------------------
-- Asistencia a clase (semanal, por organización)
insert into public.indicator_values (indicator_id, ward_id, organization_id, period_start, value_numeric)
select '40000000-0000-0000-0000-000000000001', o.ward_id, o.id, d::date, 8 + floor(random() * 25)
from public.organizations o
cross join generate_series(current_date - interval '15 weeks', current_date, interval '1 week') d;

-- Asistencia sacramental (semanal, por barrio)
insert into public.indicator_values (indicator_id, ward_id, period_start, value_numeric)
select '40000000-0000-0000-0000-000000000002', w.id, d::date, 90 + floor(random() * 80)
from public.wards w
cross join generate_series(current_date - interval '15 weeks', current_date, interval '1 week') d;

-- Consejo de barrio realizado (semanal, Sí/No)
insert into public.indicator_values (indicator_id, ward_id, period_start, value_boolean)
select '40000000-0000-0000-0000-000000000004', w.id, d::date, random() > 0.25
from public.wards w
cross join generate_series(current_date - interval '15 weeks', current_date, interval '1 week') d;

-- Entrevistas de ministración (mensual, solo EQ y SS)
insert into public.indicator_values (indicator_id, ward_id, organization_id, period_start, value_numeric)
select '40000000-0000-0000-0000-000000000003', o.ward_id, o.id, d::date, floor(random() * 15)
from public.organizations o
cross join generate_series(current_date - interval '5 months', current_date, interval '1 month') d
where o.organization_type_id in ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002');

-- Recomendaciones vigentes (trimestral, por barrio)
insert into public.indicator_values (indicator_id, ward_id, period_start, value_numeric)
select '40000000-0000-0000-0000-000000000005', w.id, d::date, 40 + floor(random() * 30)
from public.wards w
cross join generate_series(current_date - interval '9 months', current_date, interval '3 months') d;

-- Bautismos (mensual, estaca)
insert into public.indicator_values (indicator_id, period_start, value_numeric)
select '40000000-0000-0000-0000-000000000006', d::date, floor(random() * 6)
from generate_series(current_date - interval '5 months', current_date, interval '1 month') d;

-- Meta mensual de asistencia sacramental por barrio (últimos 6 meses)
insert into public.indicator_targets (indicator_id, ward_id, frequency, period_start, target_value)
select '40000000-0000-0000-0000-000000000002', w.id, 'monthly', d::date, 140
from public.wards w
cross join generate_series(current_date - interval '5 months', current_date, interval '1 month') d;

-- ---------------------------------------------------------------------------
-- Gráfico y tablero de ejemplo
-- ---------------------------------------------------------------------------
insert into public.chart_definitions (id, name, description, chart_type, config, visible_to_roles) values
  ('60000000-0000-0000-0000-000000000001', 'Asistencia sacramental mensual', 'Promedio mensual por barrio vs meta', 'combo_target',
   '{"filters":{"indicator_ids":["40000000-0000-0000-0000-000000000002"],"frequency":"monthly","group_by":"ward","include_targets":true,"relative_range":"last_6_months"}}',
   '{super_admin,admin,ward_editor,ward_viewer}'),
  ('60000000-0000-0000-0000-000000000002', 'Asistencia a clases por barrio', 'Promedio semanal', 'line',
   '{"filters":{"indicator_ids":["40000000-0000-0000-0000-000000000001"],"frequency":"weekly","group_by":"ward","relative_range":"last_12_weeks"}}',
   '{super_admin,admin,ward_editor,ward_viewer,org_editor}');

insert into public.dashboards (id, name, description, visible_to_roles, is_default) values
  ('70000000-0000-0000-0000-000000000001', 'Resumen', 'Tablero principal', '{super_admin,admin,ward_editor,ward_viewer,org_editor}', true);

insert into public.dashboard_items (dashboard_id, chart_id, position, col_span) values
  ('70000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000001', 1, 6),
  ('70000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000002', 2, 6);

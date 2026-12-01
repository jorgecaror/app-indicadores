-- Tests de RLS, reglas de negocio y auditoría.
-- Requiere los datos de supabase/seed.sql (ejecutar `npm run db:reset` antes de `npm run db:test`).
begin;
create extension if not exists pgtap with schema extensions;

select plan(35);

-- Ids del seed
\set norte '''20000000-0000-0000-0000-000000000001'''
\set sur '''20000000-0000-0000-0000-000000000002'''
\set superadmin '''50000000-0000-0000-0000-000000000001'''
\set admin '''50000000-0000-0000-0000-000000000002'''
\set editor '''50000000-0000-0000-0000-000000000003'''
\set lector '''50000000-0000-0000-0000-000000000004'''
\set primaria '''50000000-0000-0000-0000-000000000005'''
\set ind_clase '''40000000-0000-0000-0000-000000000001'''
\set ind_sacr '''40000000-0000-0000-0000-000000000002'''
\set ind_minist '''40000000-0000-0000-0000-000000000003'''
\set ind_bautismos '''40000000-0000-0000-0000-000000000006'''

-- Organizaciones de referencia
create temp table ref on commit drop as
select
  (select id from public.organizations where ward_id = :norte and organization_type_id = '10000000-0000-0000-0000-000000000005') as primaria_norte,
  (select id from public.organizations where ward_id = :sur and organization_type_id = '10000000-0000-0000-0000-000000000005') as primaria_sur,
  (select id from public.organizations where ward_id = :sur and organization_type_id = '10000000-0000-0000-0000-000000000001') as elderes_sur,
  (select id from public.organizations where ward_id = :norte and organization_type_id = '10000000-0000-0000-0000-000000000001') as elderes_norte;
grant select on ref to authenticated;

create or replace function pg_temp.login(p_user uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated',
      'email', (select email from auth.users where id = p_user))::text, true);
$$;

-- ---------------------------------------------------------------------------
-- Permisos explícitos (producción no otorga acceso automático a tablas)
-- ---------------------------------------------------------------------------
select ok(has_table_privilege('authenticated', 'public.profiles', 'select'), 'authenticated puede consultar profiles (RLS filtra)');
select ok(not has_table_privilege('authenticated', 'public.audit_log', 'insert'), 'authenticated no puede insertar en audit_log');
select ok(not has_table_privilege('anon', 'public.indicator_values', 'select'), 'anon sin acceso a tablas');

-- ---------------------------------------------------------------------------
-- Anónimo
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok('select count(*) from public.indicator_values', '42501', null, 'anon no puede leer valores');
reset role;

-- ---------------------------------------------------------------------------
-- Editor de barrio (Norte)
-- ---------------------------------------------------------------------------
select pg_temp.login(:editor);
set local role authenticated;

select is((select count(*) from public.wards)::int, 1, 'editor ve solo su barrio');
select is((select count(*) from public.indicator_values where ward_id is distinct from :norte)::int, 0,
  'editor no ve valores de otros barrios ni de estaca');
select ok((select count(*) from public.indicator_values where ward_id = :norte) > 0, 'editor ve valores de su barrio');
select is((select count(*) from public.audit_log)::int, 0, 'editor no ve auditoría');
select is((select count(*) from public.profiles)::int, 1, 'editor solo ve su perfil');

select lives_ok(
  format($$insert into public.indicator_values (indicator_id, organization_id, period_start, value_numeric)
           values (%L, %L, '2020-01-08', 12)$$, :ind_clase, (select primaria_norte from ref)),
  'editor inserta valor en organización de su barrio');
select is(
  (select period_start from public.indicator_values where indicator_id = :ind_clase
     and organization_id = (select primaria_norte from ref) and period_start = '2020-01-05'),
  '2020-01-05'::date, 'periodo semanal normalizado al domingo');
select throws_ok(
  format($$insert into public.indicator_values (indicator_id, organization_id, period_start, value_numeric)
           values (%L, %L, '2020-01-08', 12)$$, :ind_clase, (select primaria_sur from ref)),
  '42501', null, 'editor no puede insertar en otro barrio');
select throws_ok(
  format($$insert into public.indicator_values (indicator_id, period_start, value_numeric)
           values (%L, '2020-01-01', 1)$$, :ind_bautismos),
  '42501', null, 'editor no puede insertar valores de estaca');
select throws_ok(
  format($$insert into public.indicator_values (indicator_id, ward_id, period_start, value_boolean)
           values (%L, %L, '2020-01-08', true)$$, :ind_sacr, :norte),
  '23514', null, 'tipo de valor incorrecto es rechazado');
select throws_ok(
  format($$insert into public.indicator_values (indicator_id, organization_id, period_start, value_numeric)
           values (%L, %L, '2020-01-01', 3)$$, :ind_minist, (select primaria_norte from ref)),
  '23514', null, 'indicador no aplicable al tipo de organización es rechazado');
select throws_ok(
  format($$insert into public.indicator_values (indicator_id, ward_id, period_start, value_numeric)
           values (%L, %L, '2020-01-08', -5)$$, :ind_sacr, :norte),
  '23514', null, 'valor bajo el mínimo es rechazado');
select throws_ok(
  $$update public.profiles set role = 'admin' where id = auth.uid()$$,
  '42501', null, 'editor no puede cambiar su propio rol');
select throws_ok(
  $$insert into public.indicators (code, name, frequency) values ('X', 'X', 'weekly')$$,
  '42501', null, 'editor no puede crear indicadores');
select ok(
  (select bool_and(ward_id = :norte) from public.get_indicator_series('{"group_by":"ward","frequency":"monthly"}')),
  'RPC de informes respeta RLS del editor');
reset role;

-- ---------------------------------------------------------------------------
-- Auditoría del insert anterior
-- ---------------------------------------------------------------------------
select is(
  (select changed_by from public.audit_log
   where table_name = 'indicator_values' and action = 'INSERT' and new_data ->> 'period_start' = '2020-01-05'
   order by id desc limit 1),
  :editor::uuid, 'auditoría registra al autor del insert');

-- ---------------------------------------------------------------------------
-- Lector de barrio (Norte)
-- ---------------------------------------------------------------------------
select pg_temp.login(:lector);
set local role authenticated;
select ok((select count(*) from public.indicator_values where ward_id = :norte) > 0, 'lector ve valores de su barrio');
select throws_ok(
  format($$insert into public.indicator_values (indicator_id, ward_id, period_start, value_numeric)
           values (%L, %L, '2020-01-08', 100)$$, :ind_sacr, :norte),
  '42501', null, 'lector no puede insertar');
select is_empty(
  $$update public.indicator_values set value_numeric = 1 where ward_id = '20000000-0000-0000-0000-000000000001' returning id$$,
  'lector no puede actualizar');
reset role;

-- ---------------------------------------------------------------------------
-- Editor de organización (Primaria Sur)
-- ---------------------------------------------------------------------------
select pg_temp.login(:primaria);
set local role authenticated;
select is((select count(distinct organization_id) from public.indicator_values)::int, 1,
  'editor de organización ve solo su organización');
select is((select count(*) from public.indicator_values where organization_id is null)::int, 0,
  'editor de organización no ve valores de nivel barrio');
select lives_ok(
  format($$insert into public.indicator_values (indicator_id, organization_id, period_start, value_numeric)
           values (%L, %L, '2020-01-08', 20)$$, :ind_clase, (select primaria_sur from ref)),
  'editor de organización inserta en su organización');
select throws_ok(
  format($$insert into public.indicator_values (indicator_id, organization_id, period_start, value_numeric)
           values (%L, %L, '2020-01-08', 20)$$, :ind_clase, (select elderes_sur from ref)),
  '42501', null, 'editor de organización no inserta en otra organización del barrio');
reset role;

-- ---------------------------------------------------------------------------
-- Administrador: no puede alterar al administrador general
-- ---------------------------------------------------------------------------
select pg_temp.login(:admin);
set local role authenticated;
select ok((select count(*) from public.audit_log) > 0, 'admin ve auditoría');
select throws_ok(
  format($$update public.profiles set full_name = 'X' where id = %L$$, :superadmin),
  '42501', null, 'admin no puede modificar al administrador general');
select throws_ok(
  format($$delete from public.profiles where id = %L$$, :superadmin),
  '42501', null, 'admin no puede eliminar al administrador general');
select throws_ok(
  format($$update public.profiles set role = 'super_admin' where id = %L$$, :editor),
  '42501', null, 'admin no puede otorgar rol de administrador general');
select lives_ok(
  format($$update public.profiles set role = 'ward_viewer' where id = %L$$, :editor),
  'admin puede cambiar el rol de otros usuarios');
select throws_ok($$delete from public.audit_log$$, '42501', null, 'nadie puede borrar auditoría');
reset role;

-- ---------------------------------------------------------------------------
-- Administrador general: traspaso
-- ---------------------------------------------------------------------------
select pg_temp.login(:superadmin);
set local role authenticated;
select lives_ok(format('select public.transfer_super_admin(%L)', :admin), 'super admin traspasa su rol');
reset role;
select is((select id from public.profiles where role = 'super_admin'), :admin::uuid, 'nuevo administrador general');

select * from finish();
rollback;

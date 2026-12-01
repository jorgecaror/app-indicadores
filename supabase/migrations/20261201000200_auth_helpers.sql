-- =============================================================================
-- Helpers de autorización, protección del administrador general y
-- sincronización con auth.users. Ver docs/security.md y ADR-0004.
-- =============================================================================

-- Rol del usuario actual (null si no tiene perfil o está inactivo)
create function public.auth_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid()) and p.active;
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.auth_role() in ('super_admin', 'admin'), false);
$$;

create function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.auth_role() = 'super_admin', false);
$$;

-- ¿Puede el usuario actual leer datos de la unidad (barrio u organización)?
-- Unidad de estaca = (null, null): solo administradores.
create function public.can_read_unit(p_ward_id uuid, p_organization_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role public.app_role := public.auth_role();
begin
  if v_role is null then
    return false;
  end if;
  if v_role in ('super_admin', 'admin') then
    return true;
  end if;
  if p_ward_id is null then
    return false;
  end if;
  if v_role in ('ward_editor', 'ward_viewer') then
    return exists (
      select 1 from public.user_assignments ua
      where ua.user_id = (select auth.uid()) and ua.ward_id = p_ward_id
    );
  end if;
  if v_role = 'org_editor' then
    return p_organization_id is not null and exists (
      select 1 from public.user_assignments ua
      where ua.user_id = (select auth.uid()) and ua.organization_id = p_organization_id
    );
  end if;
  return false;
end;
$$;

-- ¿Puede el usuario actual escribir datos de la unidad?
create function public.can_write_unit(p_ward_id uuid, p_organization_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role public.app_role := public.auth_role();
begin
  if v_role is null or v_role = 'ward_viewer' then
    return false;
  end if;
  return public.can_read_unit(p_ward_id, p_organization_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Protección de perfiles y del administrador general
-- auth.uid() nulo = service_role / migraciones / seed (operaciones de confianza).
-- ---------------------------------------------------------------------------
create function public.protect_profiles()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_transfer boolean := coalesce(current_setting('app.transferring_super_admin', true), '') = 'on';
begin
  if v_uid is null or v_transfer then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role = 'super_admin' then
      raise exception 'No se puede crear otro administrador general' using errcode = '42501';
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if old.role = 'super_admin' then
      raise exception 'No se puede eliminar al administrador general' using errcode = '42501';
    end if;
    if old.id = v_uid then
      raise exception 'No puedes eliminar tu propio perfil' using errcode = '42501';
    end if;
    return old;
  end if;

  -- UPDATE
  if new.id <> old.id then
    raise exception 'No se puede cambiar el id del perfil' using errcode = '42501';
  end if;
  if new.email <> old.email then
    raise exception 'El correo se cambia solo mediante la gestión de usuarios' using errcode = '42501';
  end if;
  if new.role = 'super_admin' and old.role <> 'super_admin' then
    raise exception 'Use transfer_super_admin() para traspasar el rol de administrador general' using errcode = '42501';
  end if;
  if old.role = 'super_admin' then
    if v_uid <> old.id then
      raise exception 'No se puede modificar al administrador general' using errcode = '42501';
    end if;
    if new.role <> 'super_admin' or not new.active then
      raise exception 'Use transfer_super_admin() para dejar el rol de administrador general' using errcode = '42501';
    end if;
  end if;
  if not public.is_admin() and (new.role <> old.role or new.active <> old.active) then
    raise exception 'No puedes cambiar tu propio rol o estado' using errcode = '42501';
  end if;
  if old.id = v_uid and (new.role <> old.role or new.active <> old.active) then
    raise exception 'No puedes cambiar tu propio rol o estado' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger protect_profiles
before insert or update or delete on public.profiles
for each row execute function public.protect_profiles();

-- Traspaso explícito del rol de administrador general
create function public.transfer_super_admin(p_new_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if not public.is_super_admin() then
    raise exception 'Solo el administrador general puede traspasar su rol' using errcode = '42501';
  end if;
  if p_new_user_id = v_uid then
    raise exception 'El usuario ya es administrador general';
  end if;
  if not exists (select 1 from public.profiles where id = p_new_user_id and active) then
    raise exception 'El usuario destino no existe o está inactivo';
  end if;

  perform set_config('app.transferring_super_admin', 'on', true);
  update public.profiles set role = 'admin' where id = v_uid;
  update public.profiles set role = 'super_admin' where id = p_new_user_id;
  delete from public.user_assignments where user_id = p_new_user_id;
  perform set_config('app.transferring_super_admin', 'off', true);
end;
$$;

-- Alta inicial del administrador general (solo SQL editor / service_role).
-- Requiere que el usuario ya exista en auth.users (Authentication → Add user).
create function public.bootstrap_super_admin(p_email text, p_full_name text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if exists (select 1 from public.profiles where role = 'super_admin') then
    raise exception 'Ya existe un administrador general';
  end if;
  select id into v_user_id from auth.users where lower(email) = lower(p_email);
  if v_user_id is null then
    raise exception 'No existe un usuario de Auth con el correo %', p_email;
  end if;
  insert into public.profiles (id, email, full_name, role, active)
  values (v_user_id, lower(p_email), p_full_name, 'super_admin', true)
  on conflict (id) do update set role = 'super_admin', active = true;
  return v_user_id;
end;
$$;

-- Mantener profiles.email sincronizado si cambia en Auth
create function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email and new.email is not null then
    update public.profiles set email = lower(new.email) where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_updated
after update of email on auth.users
for each row execute function public.sync_profile_email();

-- Asignaciones: derivar ward_id desde la organización
create function public.user_assignments_prepare()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.organization_id is not null then
    select o.ward_id into new.ward_id from public.organizations o where o.id = new.organization_id;
  end if;
  return new;
end;
$$;

create trigger user_assignments_prepare
before insert or update on public.user_assignments
for each row execute function public.user_assignments_prepare();

-- ---------------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------------
revoke execute on function public.bootstrap_super_admin(text, text) from public, anon, authenticated;
revoke execute on function public.transfer_super_admin(uuid) from public, anon;
grant execute on function public.transfer_super_admin(uuid) to authenticated;
revoke execute on function public.auth_role(), public.is_admin(), public.is_super_admin(),
  public.can_read_unit(uuid, uuid), public.can_write_unit(uuid, uuid) from public, anon;
grant execute on function public.auth_role(), public.is_admin(), public.is_super_admin(),
  public.can_read_unit(uuid, uuid), public.can_write_unit(uuid, uuid) to authenticated;

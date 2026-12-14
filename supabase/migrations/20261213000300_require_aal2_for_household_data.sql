create or replace function private.current_user_has_aal2()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'aal') = 'aal2', false)
$$;
revoke all on function private.current_user_has_aal2() from public, anon;
grant execute on function private.current_user_has_aal2() to authenticated;

create or replace function private.current_user_household_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select hm.household_id
  from public.household_members as hm
  where hm.user_id = (select auth.uid())
    and (select private.current_user_has_aal2())
$$;

create function private.require_aal2()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.current_user_has_aal2() then
    raise exception 'Verificação em duas etapas necessária.' using errcode = '42501';
  end if;
end;
$$;
revoke all on function private.require_aal2() from public, anon, authenticated;

create or replace function public.create_household(p_name text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_household_id uuid;
  v_name text := btrim(p_name);
  v_display_name text := btrim(p_display_name);
begin
  perform private.require_aal2();

  if v_user_id is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  if v_name is null or char_length(v_name) not between 1 and 80 then
    raise exception 'Nome da casa inválido.' using errcode = '22023';
  end if;

  if v_display_name is null or char_length(v_display_name) not between 1 and 80 then
    raise exception 'Nome de exibição inválido.' using errcode = '22023';
  end if;

  insert into public.households (name, created_by)
  values (v_name, v_user_id)
  returning id into v_household_id;

  insert into public.household_members (
    household_id, user_id, role, display_name, created_by
  )
  values (v_household_id, v_user_id, 'owner', v_display_name, v_user_id);

  return v_household_id;
end;
$$;

create or replace function public.create_household_invite()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_household_id uuid;
  v_member_count integer;
  v_code text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  perform private.require_aal2();

  if v_user_id is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  select hm.household_id into v_household_id
  from public.household_members as hm
  join public.households as h on h.id = hm.household_id
  where hm.user_id = v_user_id and hm.role = 'owner'
  for update of h;

  if v_household_id is null then
    raise exception 'Somente o responsável de uma casa pode criar convites.' using errcode = '42501';
  end if;

  select count(*)::integer into v_member_count
  from public.household_members as hm
  where hm.household_id = v_household_id;

  if v_member_count >= 2 then
    raise exception 'A casa já tem os dois membros permitidos.' using errcode = '23514';
  end if;

  update public.household_invites
  set expires_at = least(expires_at, now())
  where household_id = v_household_id and used_at is null and expires_at > now();

  insert into public.household_invites (household_id, code_hash, expires_at, created_by)
  values (
    v_household_id,
    extensions.digest(convert_to(v_code, 'UTF8'), 'sha256'),
    now() + interval '48 hours',
    v_user_id
  );

  return v_code;
end;
$$;

create or replace function public.accept_household_invite(p_code text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_household_id uuid;
  v_invite_id uuid;
  v_member_count integer;
  v_display_name text := btrim(p_display_name);
begin
  perform private.require_aal2();

  if v_user_id is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  if p_code is null or p_code !~ '^[0-9a-f]{64}$' then
    raise exception 'Convite inválido ou expirado.' using errcode = '22023';
  end if;

  if v_display_name is null or char_length(v_display_name) not between 1 and 80 then
    raise exception 'Nome de exibição inválido.' using errcode = '22023';
  end if;

  select hi.household_id into v_household_id
  from public.household_invites as hi
  where hi.code_hash = extensions.digest(convert_to(p_code, 'UTF8'), 'sha256');

  if v_household_id is null then
    raise exception 'Convite inválido ou expirado.' using errcode = '22023';
  end if;

  perform 1 from public.households as h where h.id = v_household_id for update;

  select hi.id into v_invite_id
  from public.household_invites as hi
  where hi.code_hash = extensions.digest(convert_to(p_code, 'UTF8'), 'sha256')
    and hi.used_at is null
    and hi.expires_at > now()
  for update;

  if v_invite_id is null then
    raise exception 'Convite inválido ou expirado.' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.household_members as hm where hm.user_id = v_user_id
  ) then
    raise exception 'Este usuário já pertence a uma casa.' using errcode = '23505';
  end if;

  select count(*)::integer into v_member_count
  from public.household_members as hm
  where hm.household_id = v_household_id;

  if v_member_count >= 2 then
    raise exception 'A casa já tem os dois membros permitidos.' using errcode = '23514';
  end if;

  insert into public.household_members (household_id, user_id, role, display_name, created_by)
  values (v_household_id, v_user_id, 'member', v_display_name, v_user_id);

  update public.household_invites set used_at = now() where id = v_invite_id;
  return v_household_id;
end;
$$;

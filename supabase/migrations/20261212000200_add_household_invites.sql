create extension if not exists pgcrypto with schema extensions;

create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  code_hash bytea not null unique check (octet_length(code_hash) = 32),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users (id) on delete restrict
);

create index household_invites_household_id_idx
  on public.household_invites (household_id);

alter table public.household_invites enable row level security;

revoke all on public.household_invites from anon, authenticated;
grant select (id, household_id, expires_at, used_at, created_at, updated_at, created_by)
  on public.household_invites to authenticated;

create policy household_invites_select_owner
on public.household_invites for select to authenticated
using (
  household_id in (select private.current_user_household_ids())
  and exists (
    select 1
    from public.household_members as hm
    where hm.household_id = household_invites.household_id
      and hm.user_id = (select auth.uid())
      and hm.role = 'owner'
  )
);

create policy household_invites_no_direct_insert
on public.household_invites for insert to authenticated
with check (false);

create policy household_invites_no_direct_update
on public.household_invites for update to authenticated
using (false)
with check (false);

create policy household_invites_no_direct_delete
on public.household_invites for delete to authenticated
using (false);

create trigger household_invites_set_updated_at
before update on public.household_invites
for each row execute function private.set_updated_at();

create function private.audit_household_invite_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_record_id uuid;
  v_household_id uuid;
begin
  if tg_op <> 'INSERT' then v_old := to_jsonb(old) - 'code_hash'; end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new) - 'code_hash'; end if;

  v_household_id := coalesce((v_new ->> 'household_id')::uuid, (v_old ->> 'household_id')::uuid);
  v_record_id := coalesce((v_new ->> 'id')::uuid, (v_old ->> 'id')::uuid);

  insert into public.audit_log (household_id, table_name, record_id, action, changed_by, diff)
  values (v_household_id, tg_table_name, v_record_id, tg_op, auth.uid(), jsonb_build_object('old', v_old, 'new', v_new));

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.audit_household_invite_change() from public, anon, authenticated;

create trigger household_invites_audit_change
after insert or update or delete on public.household_invites
for each row execute function private.audit_household_invite_change();

create function public.create_household_invite()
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

revoke all on function public.create_household_invite() from public, anon;
grant execute on function public.create_household_invite() to authenticated;

create function public.accept_household_invite(p_code text, p_display_name text)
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

revoke all on function public.accept_household_invite(text, text) from public, anon;
grant execute on function public.accept_household_invite(text, text) to authenticated;

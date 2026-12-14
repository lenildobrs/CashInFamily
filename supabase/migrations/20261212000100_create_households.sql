create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users (id) on delete restrict
);

create table public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users (id) on delete restrict,
  unique (household_id, user_id)
);

create index household_members_household_id_idx
  on public.household_members (household_id);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null,
  table_name text not null,
  record_id uuid not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  changed_by uuid references auth.users (id) on delete set null,
  changed_at timestamptz not null default now(),
  diff jsonb not null default '{}'::jsonb
);

create index audit_log_household_changed_at_idx
  on public.audit_log (household_id, changed_at desc);

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.audit_log enable row level security;

create function private.current_user_household_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select hm.household_id
  from public.household_members as hm
  where hm.user_id = (select auth.uid())
$$;

revoke all on function private.current_user_household_ids() from public, anon;
grant execute on function private.current_user_household_ids() to authenticated;

create function public.create_household(p_name text, p_display_name text)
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

revoke all on function public.create_household(text, text) from public, anon;
grant execute on function public.create_household(text, text) to authenticated;

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.set_updated_at() from public, anon, authenticated;

create trigger households_set_updated_at
before update on public.households
for each row execute function private.set_updated_at();

create trigger household_members_set_updated_at
before update on public.household_members
for each row execute function private.set_updated_at();

create function private.audit_household_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_household_id uuid;
  v_record_id uuid;
begin
  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;

  if tg_table_name = 'households' then
    v_household_id := coalesce((v_new ->> 'id')::uuid, (v_old ->> 'id')::uuid);
  else
    v_household_id := coalesce((v_new ->> 'household_id')::uuid, (v_old ->> 'household_id')::uuid);
  end if;
  v_record_id := coalesce((v_new ->> 'id')::uuid, (v_old ->> 'id')::uuid);

  insert into public.audit_log (household_id, table_name, record_id, action, changed_by, diff)
  values (v_household_id, tg_table_name, v_record_id, tg_op, auth.uid(), jsonb_build_object('old', v_old, 'new', v_new));

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function private.audit_household_change() from public, anon, authenticated;

create trigger households_audit_change
after insert or update or delete on public.households
for each row execute function private.audit_household_change();

create trigger household_members_audit_change
after insert or update or delete on public.household_members
for each row execute function private.audit_household_change();

create policy households_select_member
on public.households for select to authenticated
using (id in (select private.current_user_household_ids()));

create policy households_update_member
on public.households for update to authenticated
using (id in (select private.current_user_household_ids()))
with check (id in (select private.current_user_household_ids()));

create policy households_no_direct_insert
on public.households for insert to authenticated
with check (false);

create policy households_no_direct_delete
on public.households for delete to authenticated
using (false);

create policy household_members_select_member
on public.household_members for select to authenticated
using (household_id in (select private.current_user_household_ids()));

create policy household_members_update_member
on public.household_members for update to authenticated
using (household_id in (select private.current_user_household_ids()))
with check (household_id in (select private.current_user_household_ids()));

create policy household_members_no_direct_insert
on public.household_members for insert to authenticated
with check (false);

create policy household_members_no_direct_delete
on public.household_members for delete to authenticated
using (false);

create policy audit_log_select_member
on public.audit_log for select to authenticated
using (household_id in (select private.current_user_household_ids()));

create policy audit_log_no_direct_insert
on public.audit_log for insert to authenticated
with check (false);

create policy audit_log_no_direct_update
on public.audit_log for update to authenticated
using (false)
with check (false);

create policy audit_log_no_direct_delete
on public.audit_log for delete to authenticated
using (false);

revoke all on public.households, public.household_members, public.audit_log
  from anon, authenticated;
grant select on public.households, public.household_members, public.audit_log to authenticated;
grant update (name) on public.households to authenticated;
grant update (display_name) on public.household_members to authenticated;

alter table public.household_members
  add constraint household_members_id_household_id_key unique (id, household_id);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  owner_member_id uuid not null,
  bank_name text not null check (char_length(btrim(bank_name)) between 1 and 80),
  type text not null check (type in ('checking', 'savings', 'payment', 'investment')),
  nickname text not null check (char_length(btrim(nickname)) between 1 and 60),
  current_balance numeric(12,2) not null default 0,
  balance_updated_at timestamptz not null default now(),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users (id) on delete restrict,
  foreign key (owner_member_id, household_id)
    references public.household_members (id, household_id) on delete restrict
);

create index accounts_household_active_idx
  on public.accounts (household_id, is_active, nickname);

alter table public.accounts enable row level security;

revoke all on public.accounts from anon, authenticated;

create policy accounts_select_member
on public.accounts for select to authenticated
using (household_id in (select private.current_user_household_ids()));

create policy accounts_insert_member
on public.accounts for insert to authenticated
with check (
  household_id in (select private.current_user_household_ids())
  and created_by = (select auth.uid())
  and exists (
    select 1
    from public.household_members as owner_member
    where owner_member.id = accounts.owner_member_id
      and owner_member.household_id = accounts.household_id
  )
);

create policy accounts_update_member
on public.accounts for update to authenticated
using (household_id in (select private.current_user_household_ids()))
with check (
  household_id in (select private.current_user_household_ids())
  and exists (
    select 1
    from public.household_members as owner_member
    where owner_member.id = accounts.owner_member_id
      and owner_member.household_id = accounts.household_id
  )
);

create policy accounts_delete_member
on public.accounts for delete to authenticated
using (household_id in (select private.current_user_household_ids()));

grant select on public.accounts to authenticated;
grant insert (household_id, owner_member_id, bank_name, type, nickname, current_balance, created_by)
  on public.accounts to authenticated;
grant update (owner_member_id, bank_name, type, nickname, current_balance, is_active)
  on public.accounts to authenticated;
grant delete on public.accounts to authenticated;

create trigger accounts_set_updated_at
before update on public.accounts
for each row execute function private.set_updated_at();

create function private.set_account_balance_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.current_balance is distinct from old.current_balance then
    new.balance_updated_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.set_account_balance_updated_at() from public, anon, authenticated;

create trigger accounts_set_balance_updated_at
before update on public.accounts
for each row execute function private.set_account_balance_updated_at();

create trigger accounts_audit_change
after insert or update or delete on public.accounts
for each row execute function private.audit_household_change();

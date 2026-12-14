alter table public.categories
  add constraint categories_id_household_kind_key unique (id, household_id, kind);

alter table public.accounts
  add constraint accounts_id_household_id_key unique (id, household_id);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  amount numeric(12,2) not null check (amount > 0),
  transaction_date date not null default current_date,
  description text not null check (char_length(btrim(description)) between 1 and 160),
  normalized_description text generated always as (lower(btrim(description))) stored,
  category_id uuid not null,
  account_id uuid,
  responsible_member_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users (id) on delete restrict,
  foreign key (category_id, household_id, kind)
    references public.categories (id, household_id, kind) on delete restrict,
  foreign key (account_id, household_id)
    references public.accounts (id, household_id) on delete restrict,
  foreign key (responsible_member_id, household_id)
    references public.household_members (id, household_id) on delete restrict
);

create index transactions_household_date_idx
  on public.transactions (household_id, transaction_date desc, created_at desc);

alter table public.transactions enable row level security;
revoke all on public.transactions from anon, authenticated;

create policy transactions_select_member
on public.transactions for select to authenticated
using (household_id in (select private.current_user_household_ids()));

create policy transactions_insert_member
on public.transactions for insert to authenticated
with check (
  household_id in (select private.current_user_household_ids())
  and created_by = (select auth.uid())
);

create policy transactions_update_member
on public.transactions for update to authenticated
using (household_id in (select private.current_user_household_ids()))
with check (household_id in (select private.current_user_household_ids()));

create policy transactions_delete_member
on public.transactions for delete to authenticated
using (household_id in (select private.current_user_household_ids()));

grant select on public.transactions to authenticated;
grant insert (household_id, kind, amount, transaction_date, description, category_id, account_id, responsible_member_id, created_by)
  on public.transactions to authenticated;
grant update (kind, amount, transaction_date, description, category_id, account_id, responsible_member_id)
  on public.transactions to authenticated;
grant delete on public.transactions to authenticated;

create trigger transactions_set_updated_at
before update on public.transactions
for each row execute function private.set_updated_at();

create trigger transactions_audit_change
after insert or update or delete on public.transactions
for each row execute function private.audit_household_change();

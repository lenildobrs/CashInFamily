create table public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  kind text not null check (kind in ('income', 'expense')),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  icon text not null check (char_length(icon) between 1 and 40),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users (id) on delete restrict,
  unique (household_id, kind, name)
);

create index categories_household_kind_idx
  on public.categories (household_id, kind, name);

alter table public.categories enable row level security;

create trigger categories_set_updated_at
before update on public.categories
for each row execute function private.set_updated_at();

create trigger categories_audit_change
after insert or update or delete on public.categories
for each row execute function private.audit_household_change();

revoke all on public.categories from anon, authenticated;

create policy categories_select_member
on public.categories for select to authenticated
using (household_id in (select private.current_user_household_ids()));

create policy categories_insert_member
on public.categories for insert to authenticated
with check (
  household_id in (select private.current_user_household_ids())
  and created_by = (select auth.uid())
);

create policy categories_update_member
on public.categories for update to authenticated
using (household_id in (select private.current_user_household_ids()))
with check (household_id in (select private.current_user_household_ids()));

create policy categories_delete_member
on public.categories for delete to authenticated
using (
  household_id in (select private.current_user_household_ids())
  and not is_default
);

grant select on public.categories to authenticated;
grant insert (household_id, name, kind, color, icon, is_default, created_by)
  on public.categories to authenticated;
grant update (name, color, icon) on public.categories to authenticated;
grant delete on public.categories to authenticated;

create function private.default_category_templates()
returns table (name text, kind text, color text, icon text)
language sql
immutable
set search_path = ''
as $$
  select * from (values
    ('Salário', 'income', '#66836B', 'BriefcaseBusiness'),
    ('Extras', 'income', '#7D9A78', 'Sparkles'),
    ('13º', 'income', '#78977E', 'Gift'),
    ('Férias', 'income', '#8AA688', 'Palmtree'),
    ('Outros', 'income', '#909A83', 'CircleEllipsis'),
    ('Moradia', 'expense', '#B87568', 'House'),
    ('Contas fixas', 'expense', '#C1876D', 'ReceiptText'),
    ('Mercado', 'expense', '#78977E', 'ShoppingBasket'),
    ('Transporte', 'expense', '#7A8EA0', 'CarFront'),
    ('Saúde', 'expense', '#759687', 'HeartPulse'),
    ('Academia', 'expense', '#8C8C65', 'Dumbbell'),
    ('Assinaturas', 'expense', '#8D7F9B', 'Repeat'),
    ('Educação', 'expense', '#71879A', 'BookOpen'),
    ('Lazer', 'expense', '#C18B65', 'PartyPopper'),
    ('Delivery', 'expense', '#C57C68', 'Bike'),
    ('Tarifas e juros', 'expense', '#A87972', 'Percent'),
    ('Financiamentos', 'expense', '#8F7A69', 'Landmark'),
    ('Outros', 'expense', '#909A83', 'CircleEllipsis')
  ) as defaults(name, kind, color, icon)
$$;
revoke all on function private.default_category_templates() from public, anon, authenticated;

create function private.seed_default_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role <> 'owner' then return new; end if;

  insert into public.categories (household_id, name, kind, color, icon, is_default, created_by)
  select new.household_id, templates.name, templates.kind, templates.color, templates.icon, true, new.user_id
  from private.default_category_templates() as templates
  on conflict (household_id, kind, name) do nothing;

  return new;
end;
$$;
revoke all on function private.seed_default_categories() from public, anon, authenticated;

create trigger household_members_seed_default_categories
after insert on public.household_members
for each row execute function private.seed_default_categories();

insert into public.categories (household_id, name, kind, color, icon, is_default, created_by)
select hm.household_id, templates.name, templates.kind, templates.color, templates.icon, true, hm.user_id
from public.household_members as hm
cross join lateral private.default_category_templates() as templates
where hm.role = 'owner'
on conflict (household_id, kind, name) do nothing;

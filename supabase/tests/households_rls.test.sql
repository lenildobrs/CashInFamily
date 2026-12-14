begin;
create extension if not exists pgtap with schema extensions;
select plan(60);

insert into auth.users (id, email)
values
  ('10000000-0000-4000-8000-000000000001', 'owner-a@test.invalid'),
  ('20000000-0000-4000-8000-000000000002', 'owner-b@test.invalid');

insert into public.households (id, name, created_by)
values
  ('a0000000-0000-4000-8000-000000000001', 'Casa A', '10000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000002', 'Casa B', '20000000-0000-4000-8000-000000000002');

insert into public.household_members (id, household_id, user_id, role, display_name, created_by)
values
  ('a1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'owner', 'Pessoa A', '10000000-0000-4000-8000-000000000001'),
  ('b1000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'owner', 'Pessoa B', '20000000-0000-4000-8000-000000000002');

insert into public.household_invites (id, household_id, code_hash, expires_at, created_by)
values
  ('c1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', decode(repeat('1', 64), 'hex'), now() + interval '1 day', '10000000-0000-4000-8000-000000000001'),
  ('c2000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', decode(repeat('2', 64), 'hex'), now() + interval '1 day', '20000000-0000-4000-8000-000000000002');

insert into public.categories (id, household_id, name, kind, color, icon, is_default, created_by)
values
  ('e1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Categoria A teste', 'expense', '#526B55', 'Tag', false, '10000000-0000-4000-8000-000000000001'),
  ('e2000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'Categoria B teste', 'expense', '#526B55', 'Tag', false, '20000000-0000-4000-8000-000000000002');

insert into public.accounts (id, household_id, owner_member_id, bank_name, type, nickname, current_balance, created_by)
values
  ('f1000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Banco A', 'checking', 'Conta principal A', 123.45, '10000000-0000-4000-8000-000000000001'),
  ('f2000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000002', 'Banco B', 'savings', 'Conta principal B', 987.65, '20000000-0000-4000-8000-000000000002');

insert into public.transactions (id, household_id, kind, amount, transaction_date, description, category_id, account_id, responsible_member_id, created_by)
values
  ('11000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'expense', 10.25, current_date, 'Compra da casa A', 'e1000000-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001'),
  ('22000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000002', 'expense', 20.50, current_date, 'Compra da casa B', 'e2000000-0000-4000-8000-000000000002', 'f2000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002');

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","aal":"aal1"}';

select is((select count(*)::integer from public.households where id = 'a0000000-0000-4000-8000-000000000001'), 0, 'A sem 2FA não acessa nem a própria casa');
select throws_ok($$select public.create_household('Casa sem 2FA', 'Pessoa A')$$, '42501', null, 'A sem 2FA não cria uma casa');
select throws_ok($$select public.create_household_invite()$$, '42501', null, 'A sem 2FA não cria convite');
select throws_ok($$select public.accept_household_invite(repeat('0', 64), 'Pessoa A')$$, '42501', null, 'A sem 2FA não aceita convite');

set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","aal":"aal2"}';

select is((select count(*)::integer from public.households where id = 'a0000000-0000-4000-8000-000000000001'), 1, 'A lê sua casa');
select is((select count(*)::integer from public.households where id = 'b0000000-0000-4000-8000-000000000002'), 0, 'A não lê a casa B');
select is((select count(*)::integer from public.household_members where id = 'a1000000-0000-4000-8000-000000000001'), 1, 'A lê seu vínculo');
select is((select count(*)::integer from public.household_members where id = 'b1000000-0000-4000-8000-000000000002'), 0, 'A não lê o vínculo B');
select is_empty($$update public.households set name = 'Alterada' where id = 'b0000000-0000-4000-8000-000000000002' returning id$$, 'A não altera a casa B');
select is_empty($$update public.household_members set display_name = 'Alterado' where id = 'b1000000-0000-4000-8000-000000000002' returning id$$, 'A não altera o vínculo B');
select throws_ok($$delete from public.households where id = 'b0000000-0000-4000-8000-000000000002'$$, '42501', null, 'A não exclui a casa B');
select throws_ok($$delete from public.household_members where id = 'b1000000-0000-4000-8000-000000000002'$$, '42501', null, 'A não exclui o vínculo B');
select is((select count(*)::integer from public.audit_log where household_id = 'b0000000-0000-4000-8000-000000000002'), 0, 'A não lê auditoria da casa B');
select throws_ok($$update public.audit_log set action = 'DELETE' where household_id = 'a0000000-0000-4000-8000-000000000001'$$, '42501', null, 'A não altera a auditoria');
select is((select count(*)::integer from public.household_invites where id = 'c1000000-0000-4000-8000-000000000001'), 1, 'A lê o convite da própria casa');
select is((select count(*)::integer from public.household_invites where id = 'c2000000-0000-4000-8000-000000000002'), 0, 'A não lê o convite da casa B');
select throws_ok($$update public.household_invites set used_at = now() where id = 'c2000000-0000-4000-8000-000000000002'$$, '42501', null, 'A não altera o convite da casa B');
select throws_ok($$select code_hash from public.household_invites where id = 'c1000000-0000-4000-8000-000000000001'$$, '42501', null, 'A não lê o hash secreto do convite');
select is((select count(*)::integer from public.categories where id = 'e1000000-0000-4000-8000-000000000001'), 1, 'A lê a categoria da própria casa');
select is((select count(*)::integer from public.categories where id = 'e2000000-0000-4000-8000-000000000002'), 0, 'A não lê a categoria da casa B');
select is_empty($$update public.categories set name = 'Alterada por A' where id = 'e2000000-0000-4000-8000-000000000002' returning id$$, 'A não altera a categoria da casa B');
select is_empty($$delete from public.categories where household_id = 'a0000000-0000-4000-8000-000000000001' and is_default returning id$$, 'A não exclui as categorias padrão');
select is((select count(*)::integer from public.accounts where id = 'f1000000-0000-4000-8000-000000000001'), 1, 'A lê a conta da própria casa');
select is((select count(*)::integer from public.accounts where id = 'f2000000-0000-4000-8000-000000000002'), 0, 'A não lê a conta da casa B');
select lives_ok($$update public.accounts set current_balance = 124.00 where id = 'f1000000-0000-4000-8000-000000000001'$$, 'A atualiza o saldo da própria conta');
select is((select balance_updated_at = transaction_timestamp() from public.accounts where id = 'f1000000-0000-4000-8000-000000000001'), true, 'O saldo grava o horário da atualização');
select is_empty($$update public.accounts set nickname = 'Conta invadida' where id = 'f2000000-0000-4000-8000-000000000002' returning id$$, 'A não altera a conta da casa B');
select is_empty($$delete from public.accounts where id = 'f2000000-0000-4000-8000-000000000002' returning id$$, 'A não exclui a conta da casa B');
select throws_ok($$insert into public.accounts (household_id, owner_member_id, bank_name, type, nickname, created_by) values ('b0000000-0000-4000-8000-000000000002', 'b1000000-0000-4000-8000-000000000002', 'Banco A', 'checking', 'Conta não autorizada', '10000000-0000-4000-8000-000000000001')$$, '42501', null, 'A não cria conta na casa B');
select is((select count(*)::integer from public.transactions where id = '11000000-0000-4000-8000-000000000001'), 1, 'A lê o lançamento da própria casa');
select is((select count(*)::integer from public.transactions where id = '22000000-0000-4000-8000-000000000002'), 0, 'A não lê o lançamento da casa B');
select is_empty($$update public.transactions set description = 'Alterado por A' where id = '22000000-0000-4000-8000-000000000002' returning id$$, 'A não altera o lançamento da casa B');
select is_empty($$delete from public.transactions where id = '22000000-0000-4000-8000-000000000002' returning id$$, 'A não exclui o lançamento da casa B');
select throws_ok($$insert into public.transactions (household_id, kind, amount, description, category_id, account_id, created_by) values ('b0000000-0000-4000-8000-000000000002', 'expense', 1.00, 'Não autorizado', 'e2000000-0000-4000-8000-000000000002', 'f2000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001')$$, '42501', null, 'A não cria lançamento na casa B');

set local request.jwt.claim.sub = '20000000-0000-4000-8000-000000000002';
set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000002","aal":"aal2"}';

select is((select count(*)::integer from public.households where id = 'b0000000-0000-4000-8000-000000000002'), 1, 'B lê sua casa');
select is((select count(*)::integer from public.households where id = 'a0000000-0000-4000-8000-000000000001'), 0, 'B não lê a casa A');
select is((select count(*)::integer from public.household_members where id = 'b1000000-0000-4000-8000-000000000002'), 1, 'B lê seu vínculo');
select is((select count(*)::integer from public.household_members where id = 'a1000000-0000-4000-8000-000000000001'), 0, 'B não lê o vínculo A');
select is_empty($$update public.households set name = 'Alterada' where id = 'a0000000-0000-4000-8000-000000000001' returning id$$, 'B não altera a casa A');
select is_empty($$update public.household_members set display_name = 'Alterado' where id = 'a1000000-0000-4000-8000-000000000001' returning id$$, 'B não altera o vínculo A');
select throws_ok($$delete from public.households where id = 'a0000000-0000-4000-8000-000000000001'$$, '42501', null, 'B não exclui a casa A');
select throws_ok($$delete from public.household_members where id = 'a1000000-0000-4000-8000-000000000001'$$, '42501', null, 'B não exclui o vínculo A');
select is((select count(*)::integer from public.audit_log where household_id = 'a0000000-0000-4000-8000-000000000001'), 0, 'B não lê auditoria da casa A');
select is((select count(*)::integer from public.household_invites where id = 'c2000000-0000-4000-8000-000000000002'), 1, 'B lê o convite da própria casa');
select is((select count(*)::integer from public.household_invites where id = 'c1000000-0000-4000-8000-000000000001'), 0, 'B não lê o convite da casa A');
select throws_ok($$update public.household_invites set used_at = now() where id = 'c1000000-0000-4000-8000-000000000001'$$, '42501', null, 'B não altera o convite da casa A');
select throws_ok($$select code_hash from public.household_invites where id = 'c2000000-0000-4000-8000-000000000002'$$, '42501', null, 'B não lê o hash secreto do convite');
select is((select count(*)::integer from public.categories where id = 'e2000000-0000-4000-8000-000000000002'), 1, 'B lê a categoria da própria casa');
select is((select count(*)::integer from public.categories where id = 'e1000000-0000-4000-8000-000000000001'), 0, 'B não lê a categoria da casa A');
select is_empty($$update public.categories set name = 'Alterada por B' where id = 'e1000000-0000-4000-8000-000000000001' returning id$$, 'B não altera a categoria da casa A');
select is((select count(*)::integer from public.accounts where id = 'f2000000-0000-4000-8000-000000000002'), 1, 'B lê a conta da própria casa');
select is((select count(*)::integer from public.accounts where id = 'f1000000-0000-4000-8000-000000000001'), 0, 'B não lê a conta da casa A');
select is_empty($$update public.accounts set nickname = 'Conta invadida' where id = 'f1000000-0000-4000-8000-000000000001' returning id$$, 'B não altera a conta da casa A');
select is_empty($$delete from public.accounts where id = 'f1000000-0000-4000-8000-000000000001' returning id$$, 'B não exclui a conta da casa A');
select throws_ok($$insert into public.accounts (household_id, owner_member_id, bank_name, type, nickname, created_by) values ('a0000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Banco B', 'checking', 'Conta não autorizada', '20000000-0000-4000-8000-000000000002')$$, '42501', null, 'B não cria conta na casa A');
select is((select count(*)::integer from public.transactions where id = '22000000-0000-4000-8000-000000000002'), 1, 'B lê o lançamento da própria casa');
select is((select count(*)::integer from public.transactions where id = '11000000-0000-4000-8000-000000000001'), 0, 'B não lê o lançamento da casa A');
select is_empty($$update public.transactions set description = 'Alterado por B' where id = '11000000-0000-4000-8000-000000000001' returning id$$, 'B não altera o lançamento da casa A');
select is_empty($$delete from public.transactions where id = '11000000-0000-4000-8000-000000000001' returning id$$, 'B não exclui o lançamento da casa A');
select throws_ok($$insert into public.transactions (household_id, kind, amount, description, category_id, account_id, created_by) values ('a0000000-0000-4000-8000-000000000001', 'expense', 1.00, 'Não autorizado', 'e1000000-0000-4000-8000-000000000001', 'f1000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002')$$, '42501', null, 'B não cria lançamento na casa A');

select * from finish();
rollback;

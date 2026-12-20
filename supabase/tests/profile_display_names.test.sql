-- AC-NOME-01: never attribute records without an identified author.
begin;
select plan(4);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('00000000-0000-4000-8000-000000000101', 'authenticated', 'authenticated', 'name-owner@example.test', '', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000102', 'authenticated', 'authenticated', 'name-other@example.test', '', now(), now(), now());
insert into public.trips (id, name, owner_id, state)
values ('00000000-0000-4000-8000-000000000110', 'Nome', '00000000-0000-4000-8000-000000000101', '{"trip":{"name":"Nome"}}');
insert into public.trip_members (trip_id, user_id, role)
values ('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000101', 'owner');
insert into public.trip_change_history (trip_id, version, author_id, author_name, changed_at, changes)
values
  ('00000000-0000-4000-8000-000000000110', 1, '00000000-0000-4000-8000-000000000101', 'Usuário sem nome', now(), array['Teste']),
  ('00000000-0000-4000-8000-000000000110', 2, null, 'Usuário sem nome', now(), array['Teste']),
  ('00000000-0000-4000-8000-000000000110', 3, '00000000-0000-4000-8000-000000000102', 'Usuário sem nome', now(), array['Teste']),
  ('00000000-0000-4000-8000-000000000110', 4, '00000000-0000-4000-8000-000000000101', 'Nome anterior', now(), array['Teste']);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
insert into public.user_profiles (user_id, display_name)
values ('00000000-0000-4000-8000-000000000101', 'Marina');
select is((select author_name from public.trip_change_history where version = 1 and trip_id = '00000000-0000-4000-8000-000000000110'), 'Marina', 'AC-NOME-01: preenche autor identificado');
select is((select author_name from public.trip_change_history where version = 2 and trip_id = '00000000-0000-4000-8000-000000000110'), 'Usuário sem nome', 'AC-NOME-01: não atribui autor ausente');
select is((select author_name from public.trip_change_history where version = 3 and trip_id = '00000000-0000-4000-8000-000000000110'), 'Usuário sem nome', 'AC-NOME-01: não atribui outro autor');
select is((select author_name from public.trip_change_history where version = 4 and trip_id = '00000000-0000-4000-8000-000000000110'), 'Nome anterior', 'AC-NOME-01: preserva nome registrado');
select * from finish();
rollback;

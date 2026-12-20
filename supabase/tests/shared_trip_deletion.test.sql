-- AC-GESTAO-04: owner confirmation is enforced by the UI and ownership by the RPC.
begin;

select plan(6);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('00000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'trip-owner@example.test', '', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'trip-member@example.test', '', now(), now(), now());

insert into public.trips (id, name, owner_id, state)
values (
  '00000000-0000-4000-8000-000000000010',
  'Trip deletion test',
  '00000000-0000-4000-8000-000000000001',
  '{"trip":{"name":"Trip deletion test"}}'::jsonb
);

insert into public.trip_members (trip_id, user_id, role)
values
  ('00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000001', 'owner'),
  ('00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000002', 'member');

insert into public.trip_invitations (trip_id, email, token_hash, created_by, expires_at)
values (
  '00000000-0000-4000-8000-000000000010',
  'invite@example.test',
  repeat('a', 64),
  '00000000-0000-4000-8000-000000000001',
  now() + interval '1 day'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
select throws_ok(
  $$select public.delete_shared_trip('00000000-0000-4000-8000-000000000010'::uuid)$$,
  '42501',
  'Trip not found or access denied',
  'AC-GESTAO-04: a member cannot delete a trip'
);
select is((select count(*)::integer from public.trips where id = '00000000-0000-4000-8000-000000000010'), 1, 'a rejected delete leaves the trip intact');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
select lives_ok(
  $$select public.delete_shared_trip('00000000-0000-4000-8000-000000000010'::uuid)$$,
  'AC-GESTAO-04: the owner can delete their trip'
);

reset role;
select is((select count(*)::integer from public.trips where id = '00000000-0000-4000-8000-000000000010'), 0, 'the trip row is deleted');
select is((select count(*)::integer from public.trip_members where trip_id = '00000000-0000-4000-8000-000000000010'), 0, 'trip membership rows cascade');
select is((select count(*)::integer from public.trip_invitations where trip_id = '00000000-0000-4000-8000-000000000010'), 0, 'trip invitations cascade');

select * from finish();
rollback;

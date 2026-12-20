create extension if not exists pgcrypto with schema extensions;

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  owner_id uuid not null references auth.users(id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 1000000),
  version bigint not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.trip_members (
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

create table if not exists public.trip_invitations (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  email text not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (trip_id, email)
);

create index if not exists trip_members_user_id_idx on public.trip_members (user_id);
create index if not exists trip_invitations_trip_id_idx on public.trip_invitations (trip_id);

alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.trip_invitations enable row level security;

revoke all on public.trips, public.trip_members, public.trip_invitations from public, anon, authenticated;
grant select on public.trips, public.trip_members to authenticated;

create or replace function public.is_trip_member(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.trip_members member
    where member.trip_id = p_trip_id
      and member.user_id = auth.uid()
  );
$$;

revoke all on function public.is_trip_member(uuid) from public, anon;
grant execute on function public.is_trip_member(uuid) to authenticated;

drop policy if exists trips_select_for_members on public.trips;
create policy trips_select_for_members
  on public.trips for select to authenticated
  using (public.is_trip_member(id));

drop policy if exists trip_members_select_for_members on public.trip_members;
create policy trip_members_select_for_members
  on public.trip_members for select to authenticated
  using (public.is_trip_member(trip_id));

create or replace function public.create_shared_trip(p_name text, p_state jsonb)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_trip public.trips%rowtype;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 1 and 120 then
    raise exception 'Trip name must be between 1 and 120 characters' using errcode = '22023';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' or octet_length(p_state::text) > 1000000 then
    raise exception 'Trip state must be a JSON object no larger than 1 MB' using errcode = '22023';
  end if;

  insert into public.trips (name, owner_id, state)
  values (btrim(p_name), v_user_id, p_state)
  returning * into v_trip;

  insert into public.trip_members (trip_id, user_id, role)
  values (v_trip.id, v_user_id, 'owner');

  return jsonb_build_object(
    'id', v_trip.id,
    'name', v_trip.name,
    'state', v_trip.state,
    'version', v_trip.version,
    'updated_at', v_trip.updated_at
  );
end;
$$;

create or replace function public.save_shared_trip(p_trip_id uuid, p_expected_version bigint, p_state jsonb)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_trip public.trips%rowtype;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null or not public.is_trip_member(p_trip_id) then
    raise exception 'Trip not found or access denied' using errcode = '42501';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' or octet_length(p_state::text) > 1000000 then
    raise exception 'Trip state must be a JSON object no larger than 1 MB' using errcode = '22023';
  end if;

  update public.trips
  set state = p_state,
      name = coalesce(nullif(btrim(p_state #>> '{trip,name}'), ''), name),
      version = version + 1,
      updated_at = clock_timestamp()
  where id = p_trip_id
    and version = p_expected_version
  returning * into v_trip;

  if found then
    return jsonb_build_object(
      'conflict', false,
      'id', v_trip.id,
      'name', v_trip.name,
      'state', v_trip.state,
      'version', v_trip.version,
      'updated_at', v_trip.updated_at
    );
  end if;

  select * into v_trip from public.trips where id = p_trip_id;
  if not found then
    raise exception 'Trip not found' using errcode = 'P0002';
  end if;
  return jsonb_build_object(
    'conflict', true,
    'id', v_trip.id,
    'name', v_trip.name,
    'state', v_trip.state,
    'version', v_trip.version,
    'updated_at', v_trip.updated_at
  );
end;
$$;

create or replace function public.create_trip_invite(p_trip_id uuid, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := lower(btrim(p_email));
  v_token text;
  v_expires_at timestamptz := now() + interval '7 days';
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = v_user_id and role = 'owner'
  ) then
    raise exception 'Only the trip owner can invite a member' using errcode = '42501';
  end if;
  if v_email is null or v_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;
  if exists (
    select 1
    from public.trip_members member
    join auth.users account on account.id = member.user_id
    where member.trip_id = p_trip_id and lower(account.email) = v_email
  ) then
    raise exception 'This email already belongs to a trip member' using errcode = '23505';
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.trip_invitations (trip_id, email, token_hash, created_by, expires_at, accepted_at)
  values (p_trip_id, v_email, encode(extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'), 'hex'), v_user_id, v_expires_at, null)
  on conflict (trip_id, email) do update
    set token_hash = excluded.token_hash,
        created_by = excluded.created_by,
        expires_at = excluded.expires_at,
        accepted_at = null,
        created_at = now();

  return jsonb_build_object('token', v_token, 'email', v_email, 'expires_at', v_expires_at);
end;
$$;

create or replace function public.accept_trip_invite(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_confirmed_at timestamptz;
  v_invite public.trip_invitations%rowtype;
  v_trip public.trips%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_token is null or p_token !~ '^[0-9a-fA-F]{64}$' then
    raise exception 'Invalid invitation link' using errcode = '22023';
  end if;

  select email, email_confirmed_at into v_email, v_confirmed_at
  from auth.users where id = v_user_id;
  if v_confirmed_at is null then
    raise exception 'Confirm your account email before accepting this invitation' using errcode = '42501';
  end if;

  select * into v_invite
  from public.trip_invitations
  where token_hash = encode(extensions.digest(convert_to(lower(p_token), 'UTF8'), 'sha256'), 'hex')
  for update;
  if not found or v_invite.accepted_at is not null or v_invite.expires_at <= now() then
    raise exception 'Invitation is invalid, expired, or already used' using errcode = '22023';
  end if;
  if lower(v_email) <> v_invite.email then
    raise exception 'Sign in with the email address that received this invitation' using errcode = '42501';
  end if;

  insert into public.trip_members (trip_id, user_id, role)
  values (v_invite.trip_id, v_user_id, 'member')
  on conflict (trip_id, user_id) do nothing;
  update public.trip_invitations set accepted_at = now() where id = v_invite.id;
  select * into v_trip from public.trips where id = v_invite.trip_id;

  return jsonb_build_object(
    'id', v_trip.id,
    'name', v_trip.name,
    'state', v_trip.state,
    'version', v_trip.version,
    'updated_at', v_trip.updated_at
  );
end;
$$;

revoke all on function public.create_shared_trip(text, jsonb) from public, anon;
revoke all on function public.save_shared_trip(uuid, bigint, jsonb) from public, anon;
revoke all on function public.create_trip_invite(uuid, text) from public, anon;
revoke all on function public.accept_trip_invite(text) from public, anon;
grant execute on function public.create_shared_trip(text, jsonb) to authenticated;
grant execute on function public.save_shared_trip(uuid, bigint, jsonb) to authenticated;
grant execute on function public.create_trip_invite(uuid, text) to authenticated;
grant execute on function public.accept_trip_invite(text) to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'trips'
  ) then
    alter publication supabase_realtime add table public.trips;
  end if;
end;
$$;

alter table public.trips replica identity full;

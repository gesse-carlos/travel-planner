alter table public.trips
  add column icon_path text,
  add constraint trips_icon_path_valid check (
    icon_path is null or icon_path ~ (
      '^' || id::text ||
      '/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$'
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-icons', 'trip-icons', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy trip_icons_select_for_members on storage.objects for select to authenticated
  using (
    bucket_id = 'trip-icons'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$'
    and exists (
      select 1 from public.trip_members member
      where member.trip_id::text = split_part(storage.objects.name, '/', 1)
        and member.user_id = auth.uid()
    )
  );

create policy trip_icons_insert_for_owners on storage.objects for insert to authenticated
  with check (
    bucket_id = 'trip-icons'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$'
    and exists (
      select 1 from public.trip_members member
      join public.trips trip on trip.id = member.trip_id
      where member.trip_id::text = split_part(storage.objects.name, '/', 1)
        and member.user_id = auth.uid()
        and trip.owner_id = member.user_id
        and member.role = 'owner'
    )
  );

create policy trip_icons_delete_for_owners on storage.objects for delete to authenticated
  using (
    bucket_id = 'trip-icons'
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$'
    and not exists (
      select 1 from public.trips trip
      where trip.id::text = split_part(storage.objects.name, '/', 1)
        and trip.icon_path = storage.objects.name
    )
    and exists (
      select 1 from public.trip_members member
      join public.trips trip on trip.id = member.trip_id
      where member.trip_id::text = split_part(storage.objects.name, '/', 1)
        and member.user_id = auth.uid()
        and trip.owner_id = member.user_id
        and member.role = 'owner'
    )
  );

create or replace function public.set_shared_trip_icon(
  p_trip_id uuid,
  p_expected_version bigint,
  p_icon_path text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_trip public.trips%rowtype;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null or not exists (
    select 1
    from public.trip_members member
    join public.trips trip on trip.id = member.trip_id
    where member.trip_id = p_trip_id
      and member.user_id = v_user_id
      and member.role = 'owner'
      and trip.owner_id = v_user_id
  ) then
    raise exception 'Only the trip owner can change its icon' using errcode = '42501';
  end if;
  if p_icon_path is not null and p_icon_path !~ (
    '^' || p_trip_id::text ||
    '/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$'
  ) then
    raise exception 'Invalid trip icon path' using errcode = '22023';
  end if;
  if p_icon_path is not null and not exists (
    select 1 from storage.objects
    where bucket_id = 'trip-icons' and name = p_icon_path
  ) then
    raise exception 'Trip icon file not found' using errcode = 'P0002';
  end if;

  update public.trips
  set icon_path = p_icon_path,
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
      'icon_path', v_trip.icon_path,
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
    'icon_path', v_trip.icon_path,
    'version', v_trip.version,
    'updated_at', v_trip.updated_at
  );
end;
$$;

revoke all on function public.set_shared_trip_icon(uuid, bigint, text) from public, anon;
grant execute on function public.set_shared_trip_icon(uuid, bigint, text) to authenticated;

notify pgrst, 'reload schema';

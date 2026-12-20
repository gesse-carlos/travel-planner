create or replace function public.delete_shared_trip(p_trip_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  delete from public.trips as trip
  where trip.id = p_trip_id
    and trip.owner_id = v_user_id
    and exists (
      select 1
      from public.trip_members as owner
      where owner.trip_id = trip.id
        and owner.user_id = v_user_id
        and owner.role = 'owner'
    );

  if not found then
    raise exception 'Trip not found or access denied' using errcode = '42501';
  end if;

  return jsonb_build_object('id', p_trip_id, 'deleted', true);
end;
$$;

revoke all on function public.delete_shared_trip(uuid) from public, anon;
grant execute on function public.delete_shared_trip(uuid) to authenticated;

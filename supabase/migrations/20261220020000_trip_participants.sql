create or replace function public.get_trip_participants(p_trip_id uuid)
returns table (user_id uuid, display_name text, icon text, photo_path text)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null or not public.is_trip_member(p_trip_id) then
    raise exception 'Trip not found or access denied' using errcode = '42501';
  end if;

  return query
  select member.user_id,
    coalesce(nullif(btrim(left(regexp_replace(coalesce(
      nullif(btrim(profile.display_name), ''),
      nullif(btrim(account.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(account.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(account.raw_user_meta_data ->> 'name'), ''),
      ''
    ), '[[:cntrl:]]', ' ', 'g'), 120)), ''), 'Usuário sem nome'),
    profile.icon, profile.photo_path
  from public.trip_members member
  join auth.users account on account.id = member.user_id
  left join public.user_profiles profile on profile.user_id = member.user_id
  where member.trip_id = p_trip_id
  order by case when member.role = 'owner' then 0 else 1 end, member.joined_at, member.user_id;
end;
$$;

revoke all on function public.get_trip_participants(uuid) from public, anon;
grant execute on function public.get_trip_participants(uuid) to authenticated;
notify pgrst, 'reload schema';

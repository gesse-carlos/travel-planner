create table public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  icon text check (icon is null or icon in ('users', 'heart', 'pin', 'calendar'))
);

alter table public.user_profiles enable row level security;
revoke all on public.user_profiles from public, anon, authenticated;
grant select, insert, update on public.user_profiles to authenticated;

create policy user_profiles_read on public.user_profiles for select to authenticated
  using (
    user_id = auth.uid() or exists (
      select 1 from public.trip_members member
      where member.user_id = user_profiles.user_id
        and public.is_trip_member(member.trip_id)
    )
  );
create policy user_profiles_insert on public.user_profiles for insert to authenticated
  with check (user_id = auth.uid());
create policy user_profiles_update on public.user_profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.user_profiles
  add column display_name text,
  add constraint user_profiles_display_name_valid check (
    display_name is null or (
      display_name = btrim(display_name)
      and char_length(display_name) between 1 and 120
      and display_name !~ '[[:cntrl:]]'
    )
  );

create function public.set_trip_change_profile_name()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_name text;
begin
  select display_name into v_name from public.user_profiles where user_id = new.author_id;
  if v_name is not null then
    new.author_name := v_name;
  end if;
  return new;
end;
$$;

revoke all on function public.set_trip_change_profile_name() from public, anon, authenticated;
create trigger trip_change_profile_name_before_insert
before insert on public.trip_change_history
for each row execute function public.set_trip_change_profile_name();

create function public.fill_unnamed_trip_changes()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if new.user_id = auth.uid() and new.display_name is not null then
    update public.trip_change_history
      set author_name = new.display_name
      where author_id = new.user_id and author_name = 'Usuário sem nome';
  end if;
  return new;
end;
$$;

revoke all on function public.fill_unnamed_trip_changes() from public, anon, authenticated;
create trigger user_profiles_fill_unnamed_trip_changes
after insert or update of display_name on public.user_profiles
for each row execute function public.fill_unnamed_trip_changes();

notify pgrst, 'reload schema';

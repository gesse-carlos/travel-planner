create table public.trip_change_history (
  trip_id uuid not null references public.trips(id) on delete cascade,
  version bigint not null,
  author_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  changed_at timestamptz not null,
  changes text[] not null,
  primary key (trip_id, version)
);

alter table public.trip_change_history enable row level security;
revoke all on public.trip_change_history from public, anon, authenticated;
grant select on public.trip_change_history to authenticated;

create policy trip_change_history_select_for_members
  on public.trip_change_history for select to authenticated
  using (public.is_trip_member(trip_id));

create or replace function public.record_trip_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_author text;
  v_changes text[] := array[]::text[];
  v_entry record;
begin
  if v_user_id is null or not public.is_trip_member(new.id) then
    raise exception 'Trip not found or access denied' using errcode = '42501';
  end if;

  select left(regexp_replace(btrim(coalesce(
    nullif(btrim(raw_user_meta_data ->> 'display_name'), ''),
    nullif(btrim(raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(raw_user_meta_data ->> 'name'), ''),
    'Usuário sem nome'
  )), '[[:cntrl:]]', ' ', 'g'), 120)
  into v_author from auth.users where id = v_user_id;

  for v_entry in select * from (values
    ('trip', 'Dados da viagem'),
    ('stops', 'Cronograma'),
    ('activities', 'Lugares e atividades'),
    ('dayNotes', 'Notas do roteiro'),
    ('comments', 'Comentários'),
    ('stays', 'Hospedagens'),
    ('transports', 'Transportes'),
    ('reservations', 'Reservas'),
    ('budgets', 'Orçamento'),
    ('prepTasks', 'Checklist de preparação'),
    ('packingTasks', 'Checklist de bagagem'),
    ('documents', 'Documentos e notas')
  ) as sections(key, label)
  loop
    if old.state -> v_entry.key is distinct from new.state -> v_entry.key then
      v_changes := array_append(v_changes, v_entry.label);
    end if;
  end loop;

  if old.state - array['trip','stops','activities','dayNotes','comments','stays','transports','reservations','budgets','prepTasks','packingTasks','documents']
     is distinct from
     new.state - array['trip','stops','activities','dayNotes','comments','stays','transports','reservations','budgets','prepTasks','packingTasks','documents'] then
    v_changes := array_append(v_changes, 'Outros dados da viagem');
  end if;
  if cardinality(v_changes) = 0 then
    v_changes := array['Sincronização sem alteração de conteúdo'];
  end if;

  insert into public.trip_change_history (trip_id, version, author_id, author_name, changed_at, changes)
  values (new.id, new.version, v_user_id, coalesce(nullif(btrim(v_author), ''), 'Usuário sem nome'), new.updated_at, v_changes);
  return new;
end;
$$;

revoke all on function public.record_trip_change() from public, anon, authenticated;

create trigger trip_change_history_after_update
after update of state on public.trips
for each row execute function public.record_trip_change();

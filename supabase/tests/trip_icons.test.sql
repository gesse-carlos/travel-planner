begin;

select plan(8);

select has_column('public', 'trips', 'icon_path', 'viagem armazena o caminho privado do ícone');
select is((select public from storage.buckets where id = 'trip-icons'), false, 'bucket privado');
select is((select file_size_limit from storage.buckets where id = 'trip-icons'), 2097152::bigint, 'limite de 2 MiB');
select is(
  (select allowed_mime_types from storage.buckets where id = 'trip-icons'),
  array['image/jpeg', 'image/png', 'image/webp']::text[], 'MIME permitidos'
);
select ok(to_regprocedure('public.set_shared_trip_icon(uuid,bigint,text)') is not null, 'RPC de ícone existe');
select ok(exists (
  select 1 from pg_policies
  where schemaname = 'storage' and tablename = 'objects'
    and policyname = 'trip_icons_select_for_members' and cmd = 'SELECT'
), 'leitura é controlada por política de Storage');
select ok(exists (
  select 1 from pg_policies
  where schemaname = 'storage' and tablename = 'objects'
    and policyname = 'trip_icons_insert_for_owners' and cmd = 'INSERT'
), 'upload é controlado por política de Storage');
select ok(exists (
  select 1 from pg_policies
  where schemaname = 'storage' and tablename = 'objects'
    and policyname = 'trip_icons_delete_for_owners' and cmd = 'DELETE'
), 'remoção é controlada por política de Storage');

select * from finish();
rollback;

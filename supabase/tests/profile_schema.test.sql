begin;

select plan(9);

select has_table('public', 'trip_change_history', 'migration do histórico criou a tabela');
select has_table('public', 'user_profiles', 'migration de perfil criou a tabela');
select has_column('public', 'user_profiles', 'photo_path', 'migration de fotos adicionou photo_path');
select has_column('public', 'user_profiles', 'display_name', 'migration de nome adicionou display_name');
select is(
  (select count(*)::integer from supabase_migrations.schema_migrations
   where version in ('20261219210000', '20261219213000', '20261219220000', '20261219230000', '20261220000000')),
  5, 'todas as cinco migrations estão registradas'
);
select is((select public from storage.buckets where id = 'profile-photos'), true, 'bucket público');
select is((select file_size_limit from storage.buckets where id = 'profile-photos'), 2097152::bigint, 'limite de 2 MiB');
select is(
  (select allowed_mime_types from storage.buckets where id = 'profile-photos'),
  array['image/jpeg', 'image/png', 'image/webp']::text[], 'MIME permitidos'
);
select col_is_null('public', 'user_profiles', 'photo_path', 'photo_path aceita null');

select * from finish();
rollback;

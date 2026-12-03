-- Ejecutar desde una conexión administrativa. Todo se revierte: no crea
-- cuentas de Clerk ni conserva datos de prueba en el proyecto.
begin;
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if has_table_privilege(r, 'public.reviews', 'TRUNCATE') or has_table_privilege(r, 'public.profiles', 'TRUNCATE') then
      raise exception 'FAIL: % puede truncar tablas', r;
    end if;
    if has_table_privilege(r, 'public.profiles', 'DELETE') then
      raise exception 'FAIL: % puede borrar perfiles', r;
    end if;
    if has_column_privilege(r, 'public.reviews', 'user_id', 'INSERT') or has_column_privilege(r, 'public.reviews', 'user_id', 'UPDATE')
       or has_column_privilege(r, 'public.profiles', 'user_id', 'UPDATE') or has_column_privilege(r, 'public.reviews', 'created_at', 'UPDATE') then
      raise exception 'FAIL: % puede fijar el autor o las fechas', r;
    end if;
    if has_function_privilege(r, 'public.consume_places_request_budget()', 'EXECUTE') then
      raise exception 'FAIL: % puede consumir el presupuesto de Places', r;
    end if;
    if has_schema_privilege(r, 'private', 'USAGE') then
      raise exception 'FAIL: % puede usar el esquema private', r;
    end if;
  end loop;
  if has_table_privilege('anon', 'public.reviews', 'INSERT') or has_table_privilege('anon', 'public.reviews', 'UPDATE')
     or has_table_privilege('anon', 'public.reviews', 'DELETE') then
    raise exception 'FAIL: un invitado puede escribir reseñas';
  end if;
  if exists (select 1 from storage.buckets where id in ('avatars', 'review-photos')
             and (file_size_limit is distinct from 5242880 or allowed_mime_types is distinct from array['image/jpeg', 'image/png', 'image/webp'])) then
    raise exception 'FAIL: buckets sin límite de tamaño o tipos MIME';
  end if;
  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
             where n.nspname in ('public', 'private') and c.relkind in ('r', 'p') and not c.relrowsecurity) then
    raise exception 'FAIL: hay tablas sin RLS';
  end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"user_CommunityTestA20261025","iss":"https://nice-ram-6613.clerk.accounts.dev","role":"authenticated"}', true);
insert into public.profiles (display_name) values ('Prueba A');
insert into public.reviews (google_place_id,rating,comment) values ('community_rls_test_20261025',5,'Comentario de prueba A');

do $$
begin
  begin
    insert into public.reviews (google_place_id,rating,comment) values ('community_rls_test_20261025',4,'Duplicado');
    raise exception 'FAIL: se permitió una reseña duplicada';
  exception when unique_violation then null; end;
  begin
    insert into public.reviews (google_place_id,rating,comment) values ('community_rls_test_invalid',6,'Calificación inválida');
    raise exception 'FAIL: se permitió una calificación fuera de rango';
  exception when check_violation then null; end;
  begin
    update public.reviews set user_id = 'user_CommunityTestB20261025' where google_place_id = 'community_rls_test_20261025';
    raise exception 'FAIL: se permitió cambiar el autor';
  exception when insufficient_privilege then null; end;
  begin
    update public.reviews set google_place_id = 'otro_lugar' where google_place_id = 'community_rls_test_20261025';
    raise exception 'FAIL: se permitió cambiar el lugar de la reseña';
  exception when insufficient_privilege then null; end;
  begin
    update public.profiles set avatar_path = 'user_CommunityTestB20261025/a.jpg' where user_id = 'user_CommunityTestA20261025';
    raise exception 'FAIL: se permitió una foto de perfil en carpeta ajena';
  exception when check_violation then null; end;
  begin
    update public.reviews set photo_path = 'user_CommunityTestB20261025/a.jpg' where user_id = 'user_CommunityTestA20261025';
    raise exception 'FAIL: se permitió una foto de reseña en carpeta ajena';
  exception when check_violation then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('avatars', 'user_CommunityTestB20261025/a.jpg');
    raise exception 'FAIL: se permitió subir a la carpeta de otro usuario';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('avatars', 'user_CommunityTestA20261025/x.html');
    raise exception 'FAIL: se permitió subir un archivo que no es imagen';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('avatars', 'user_CommunityTestA20261025/sub/a.jpg');
    raise exception 'FAIL: se permitió una subcarpeta en Storage';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.reviews (google_place_id,user_id,rating,comment) values ('community_rls_test_spoof','user_CommunityTestB20261025',5,'Suplantación');
    raise exception 'FAIL: se permitió publicar como otro usuario';
  exception when insufficient_privilege then null; end;
end $$;
update public.profiles set avatar_path = 'user_CommunityTestA20261025/a.jpg' where user_id = 'user_CommunityTestA20261025';
update public.reviews set photo_path = 'user_CommunityTestA20261025/a.jpg' where user_id = 'user_CommunityTestA20261025';
insert into storage.objects (bucket_id, name) values ('review-photos', 'user_CommunityTestA20261025/a.jpg');

select set_config('request.jwt.claims', '{"sub":"user_CommunityTestB20261025","iss":"https://nice-ram-6613.clerk.accounts.dev","role":"authenticated"}', true);
insert into public.profiles (display_name) values ('Prueba B');
do $$
declare affected integer;
begin
  update public.reviews set comment = 'Edición ajena' where user_id = 'user_CommunityTestA20261025';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: se permitió editar una reseña ajena'; end if;
  delete from public.reviews where user_id = 'user_CommunityTestA20261025';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: se permitió borrar una reseña ajena'; end if;
  update public.profiles set display_name = 'Identidad ajena' where user_id = 'user_CommunityTestA20261025';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: se permitió editar un perfil ajeno'; end if;
  update public.profiles set avatar_path = null where user_id = 'user_CommunityTestA20261025';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: se permitió quitar la foto de un perfil ajeno'; end if;
  delete from storage.objects where name like 'user_CommunityTestA20261025/%';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FAIL: se permitió borrar fotos ajenas'; end if;
  if exists (select 1 from storage.objects where name like 'user_CommunityTestA20261025/%') then
    raise exception 'FAIL: se pueden listar fotos ajenas en Storage';
  end if;
end $$;

set local role anon;
select set_config('request.jwt.claims', '{}', true);
do $$
begin
  if (select count(*) from public.profiles where user_id = 'user_CommunityTestB20261025') <> 0 then
    raise exception 'FAIL: se expuso un perfil sin reseñas';
  end if;
  if (select count(*) from public.reviews r join public.profiles p on p.user_id = r.user_id where r.google_place_id = 'community_rls_test_20261025') <> 1 then
    raise exception 'FAIL: el invitado no puede leer la reseña y su nombre público';
  end if;
  begin
    insert into public.reviews (google_place_id,rating,comment) values ('community_rls_test_anon',5,'No debe publicarse');
    raise exception 'FAIL: un invitado pudo publicar';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.reviews where google_place_id = 'community_rls_test_20261025';
    raise exception 'FAIL: un invitado pudo borrar reseñas';
  exception when insufficient_privilege then null; end;
  begin
    update public.reviews set rating = 1 where google_place_id = 'community_rls_test_20261025';
    raise exception 'FAIL: un invitado pudo editar reseñas';
  exception when insufficient_privilege then null; end;
  begin
    truncate public.reviews;
    raise exception 'FAIL: un invitado pudo truncar reseñas';
  exception when insufficient_privilege then null; end;
  begin
    perform public.consume_places_request_budget();
    raise exception 'FAIL: un invitado pudo consumir el presupuesto de Places';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects (bucket_id, name) values ('avatars', 'user_CommunityTestA20261025/anon.jpg');
    raise exception 'FAIL: un invitado pudo subir fotos';
  exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"user_CommunityTestB20261025","iss":"https://otra-instancia.clerk.accounts.dev","role":"authenticated"}', true);
do $$
begin
  begin
    insert into public.reviews (google_place_id,rating,comment) values ('community_rls_test_issuer',5,'Instancia equivocada');
    raise exception 'FAIL: se aceptó otra instancia de autenticación';
  exception when insufficient_privilege then null; end;
end $$;

select set_config('request.jwt.claims', '{"sub":"user_CommunityTestB20261025","iss":"https://nice-ram-6613.clerk.accounts.dev","role":"authenticated"}', true);
insert into public.reviews (google_place_id,rating,comment) values ('community_rls_test_20261025',3,'Comentario de prueba B');
update public.profiles set display_name = 'Nombre actualizado' where user_id = 'user_CommunityTestB20261025';
update public.reviews set comment = 'Comentario actualizado' where user_id = 'user_CommunityTestB20261025';
do $$
begin
  if not exists (select 1 from public.community_rating_stats(array['community_rls_test_20261025']) where review_count = 2 and rating_avg = 4) then
    raise exception 'FAIL: promedio o contador incorrectos';
  end if;
  if not exists (select 1 from public.profiles where user_id = 'user_CommunityTestB20261025' and display_name = 'Nombre actualizado') then
    raise exception 'FAIL: no se pudo editar el perfil propio';
  end if;
  if not exists (select 1 from public.reviews where user_id = 'user_CommunityTestB20261025' and comment = 'Comentario actualizado') then
    raise exception 'FAIL: no se pudo editar la reseña propia';
  end if;
end $$;
delete from public.reviews where user_id = 'user_CommunityTestB20261025';
do $$
begin
  if not exists (select 1 from public.community_rating_stats(array['community_rls_test_20261025']) where review_count = 1 and rating_avg = 5) then
    raise exception 'FAIL: no se pudo eliminar la reseña propia';
  end if;
end $$;
rollback;
select 'PASS: propietarios, fotos, invitados, emisor, validación, unicidad, perfiles, reseñas y agregados; sin datos persistidos' as result;

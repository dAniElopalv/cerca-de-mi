-- Endurecimiento: no cambia el comportamiento de la app, cierra huecos por omisión.

-- 1. Tablas y funciones futuras de public no quedan abiertas a anon/authenticated
--    por los privilegios por defecto de Supabase; cada migración debe dar GRANT explícito.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;

-- Reafirma que el cliente no puede truncar, referenciar ni crear triggers, y que
-- solo puede escribir las columnas permitidas (nunca user_id, id ni fechas).
revoke truncate, references, trigger on public.profiles, public.reviews from anon, authenticated;
revoke insert, update, delete on public.profiles, public.reviews from anon;
revoke all on schema private from public, anon, authenticated;

-- 2. Los buckets pudieron existir antes con otra configuración (on conflict do nothing):
--    se fuerzan el tamaño máximo y los tipos MIME permitidos.
update storage.buckets
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id in ('avatars', 'review-photos');

-- 3. La subida exige el mismo formato que avatar_path/photo_path: <sub>/<id>.(jpg|png|webp).
--    Antes bastaba la carpeta, así que se podían subir nombres arbitrarios (p. ej. .html, subcarpetas).
alter policy community_photos_insert_own on storage.objects
  with check (
    bucket_id in ('avatars', 'review-photos')
    and (storage.foldername(name))[1] = ((select auth.jwt())->>'sub')
    and name ~ '^user_[A-Za-z0-9]+/[A-Za-z0-9_-]+\.(jpg|png|webp)$'
    and ((select auth.jwt())->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev'
  );

-- Fotos de perfil y de reseñas. Cada archivo vive en <user_id>/ de su bucket y
-- solo su dueño (sub de Clerk) puede subirlo. Lectura pública por URL.
alter table public.profiles add column avatar_path text
  constraint profiles_avatar_path check (
    avatar_path is null or (split_part(avatar_path, '/', 1) = user_id and avatar_path ~ '^user_[A-Za-z0-9]+/[A-Za-z0-9_-]+\.(jpg|png|webp)$')
  );
alter table public.reviews add column photo_path text
  constraint reviews_photo_path check (
    photo_path is null or (split_part(photo_path, '/', 1) = user_id and photo_path ~ '^user_[A-Za-z0-9]+/[A-Za-z0-9_-]+\.(jpg|png|webp)$')
  );
grant insert (avatar_path), update (avatar_path) on public.profiles to authenticated;
grant insert (photo_path), update (photo_path) on public.reviews to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('review-photos', 'review-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy community_photos_insert_own on storage.objects for insert to authenticated
  with check (
    bucket_id in ('avatars', 'review-photos')
    and (storage.foldername(name))[1] = ((select auth.jwt())->>'sub')
    and ((select auth.jwt())->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev'
  );

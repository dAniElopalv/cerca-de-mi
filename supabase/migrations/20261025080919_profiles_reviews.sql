-- Identidad de Clerk: sub es texto, no un UUID de auth.users.
-- Solo se conserva el place_id de Google; nunca su nombre, ubicación o contenido.
create table public.profiles (
  user_id text primary key default (auth.jwt()->>'sub'),
  display_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_clerk_id check (user_id ~ '^user_[A-Za-z0-9]+$' and char_length(user_id) <= 128),
  constraint profiles_display_name check (char_length(btrim(display_name)) between 2 and 60 and char_length(display_name) <= 60)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  google_place_id text not null,
  user_id text not null default (auth.jwt()->>'sub') references public.profiles(user_id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(btrim(comment)) between 3 and 2000 and char_length(comment) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_place_id check (google_place_id ~ '^[A-Za-z0-9_-]{1,255}$'),
  constraint reviews_one_per_user_place unique (google_place_id, user_id)
);
create index reviews_author_idx on public.reviews (user_id, created_at desc);
create index reviews_place_feed_idx on public.reviews (google_place_id, created_at desc, id desc);

alter table public.profiles enable row level security;
alter table public.reviews enable row level security;
revoke all on public.profiles, public.reviews from anon, authenticated;
grant select on public.profiles, public.reviews to anon, authenticated;
grant insert (display_name) on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant insert (google_place_id, rating, comment) on public.reviews to authenticated;
grant update (rating, comment) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

-- Un perfil sin reseñas solo es visible para su dueño. Los autores publicados
-- exponen únicamente su identificador, nombre público y fechas, nunca su correo.
create policy profiles_read on public.profiles for select to anon, authenticated using (
  user_id = (select auth.jwt()->>'sub')
  or exists (select 1 from public.reviews r where r.user_id = profiles.user_id)
);
create policy profiles_insert_own on public.profiles for insert to authenticated
  with check (user_id = (select auth.jwt()->>'sub'));
create policy profiles_update_own on public.profiles for update to authenticated
  using (user_id = (select auth.jwt()->>'sub'))
  with check (user_id = (select auth.jwt()->>'sub'));
create policy profiles_trusted_issuer on public.profiles as restrictive for all to authenticated
  using ((select auth.jwt()->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev')
  with check ((select auth.jwt()->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev');

create policy reviews_read on public.reviews for select to anon, authenticated using (true);
create policy reviews_insert_own on public.reviews for insert to authenticated
  with check (user_id = (select auth.jwt()->>'sub'));
create policy reviews_update_own on public.reviews for update to authenticated
  using (user_id = (select auth.jwt()->>'sub'))
  with check (user_id = (select auth.jwt()->>'sub'));
create policy reviews_delete_own on public.reviews for delete to authenticated
  using (user_id = (select auth.jwt()->>'sub'));
create policy reviews_trusted_issuer on public.reviews as restrictive for all to authenticated
  using ((select auth.jwt()->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev')
  with check ((select auth.jwt()->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev');

create function public.touch_community_updated_at() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
revoke all on function public.touch_community_updated_at() from public, anon, authenticated;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.touch_community_updated_at();
create trigger reviews_updated_at before update on public.reviews
  for each row execute function public.touch_community_updated_at();

create function public.community_rating_stats(place_ids text[])
returns table (google_place_id text, review_count bigint, rating_avg numeric)
language plpgsql stable security invoker set search_path = '' as $$
begin
  if coalesce(cardinality(place_ids), 0) > 60 then
    raise exception 'Demasiados lugares' using errcode = '22023';
  end if;
  return query
    select r.google_place_id, count(*), round(avg(r.rating), 2)
    from public.reviews r where r.google_place_id = any(place_ids)
    group by r.google_place_id;
end;
$$;
revoke all on function public.community_rating_stats(text[]) from public, anon, authenticated;
grant execute on function public.community_rating_stats(text[]) to anon, authenticated;

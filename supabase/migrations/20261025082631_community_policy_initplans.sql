-- Mantener la lectura del JWT como subconsulta escalar independiente.
alter policy profiles_read on public.profiles using (
  user_id = ((select auth.jwt())->>'sub')
  or exists (select 1 from public.reviews r where r.user_id = profiles.user_id)
);
alter policy profiles_insert_own on public.profiles
  with check (user_id = ((select auth.jwt())->>'sub'));
alter policy profiles_update_own on public.profiles
  using (user_id = ((select auth.jwt())->>'sub'))
  with check (user_id = ((select auth.jwt())->>'sub'));
alter policy profiles_trusted_issuer on public.profiles
  using (((select auth.jwt())->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev')
  with check (((select auth.jwt())->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev');
alter policy reviews_insert_own on public.reviews
  with check (user_id = ((select auth.jwt())->>'sub'));
alter policy reviews_update_own on public.reviews
  using (user_id = ((select auth.jwt())->>'sub'))
  with check (user_id = ((select auth.jwt())->>'sub'));
alter policy reviews_delete_own on public.reviews
  using (user_id = ((select auth.jwt())->>'sub'));
alter policy reviews_trusted_issuer on public.reviews
  using (((select auth.jwt())->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev')
  with check (((select auth.jwt())->>'iss') = 'https://nice-ram-6613.clerk.accounts.dev');

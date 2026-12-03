-- Presupuesto de consultas de la beta: no guarda coordenadas, IPs ni datos de Google.
create schema if not exists private;

create table private.places_request_budget (
  bucket text primary key check (bucket in ('day', 'minute')),
  window_start timestamptz not null,
  requests integer not null default 0 check (requests >= 0)
);
alter table private.places_request_budget enable row level security;
revoke all on table private.places_request_budget from public, anon, authenticated;

create function public.consume_places_request_budget()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_time_utc timestamptz := now();
  day_start timestamptz := date_trunc('day', now() at time zone 'UTC') at time zone 'UTC';
  minute_start timestamptz := date_trunc('minute', now());
  day_requests integer;
  minute_requests integer;
begin
  perform pg_advisory_xact_lock(719624001);

  insert into private.places_request_budget (bucket, window_start)
  values ('day', day_start), ('minute', minute_start)
  on conflict (bucket) do update
    set window_start = excluded.window_start,
        requests = case
          when private.places_request_budget.window_start = excluded.window_start
          then private.places_request_budget.requests else 0 end;

  select requests into day_requests from private.places_request_budget where bucket = 'day';
  select requests into minute_requests from private.places_request_budget where bucket = 'minute';

  if day_requests >= 60 then
    return jsonb_build_object('allowed', false, 'retry_after',
      greatest(1, ceil(extract(epoch from (day_start + interval '1 day' - current_time_utc)))::integer));
  end if;
  if minute_requests >= 12 then
    return jsonb_build_object('allowed', false, 'retry_after',
      greatest(1, ceil(extract(epoch from (minute_start + interval '1 minute' - current_time_utc)))::integer));
  end if;

  update private.places_request_budget set requests = requests + 1;
  return jsonb_build_object('allowed', true, 'retry_after', 0);
end;
$$;

revoke all on function public.consume_places_request_budget() from public, anon, authenticated;
grant execute on function public.consume_places_request_budget() to service_role;

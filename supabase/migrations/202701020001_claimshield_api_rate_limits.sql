-- Persistent per-user API rate limits for ClaimShield AI.
-- Apply this migration in Supabase before enabling the updated API routes.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.claimshield_api_rate_limits (
  user_id uuid not null,
  route text not null,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0,
  primary key (user_id, route),
  constraint claimshield_api_rate_limits_count_nonnegative check (request_count >= 0)
);

revoke all on table private.claimshield_api_rate_limits from public, anon, authenticated;

create or replace function public.claimshield_consume_rate_limit(p_route text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_limit integer;
  v_window_seconds integer := 60;
  v_count integer;
  v_now timestamptz := clock_timestamp();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  case p_route
    when 'analyze' then v_limit := 10;
    when 'compare' then v_limit := 5;
    else
      raise exception 'Unknown rate-limit route' using errcode = '22023';
  end case;

  insert into private.claimshield_api_rate_limits
    (user_id, route, window_started_at, request_count)
  values
    (v_user_id, p_route, v_now, 1)
  on conflict (user_id, route) do update
    set window_started_at = case
          when private.claimshield_api_rate_limits.window_started_at <= v_now - make_interval(secs => v_window_seconds)
          then v_now
          else private.claimshield_api_rate_limits.window_started_at
        end,
        request_count = case
          when private.claimshield_api_rate_limits.window_started_at <= v_now - make_interval(secs => v_window_seconds)
          then 1
          else private.claimshield_api_rate_limits.request_count + 1
        end
  returning request_count into v_count;

  return v_count <= v_limit;
end;
$$;

revoke all on function public.claimshield_consume_rate_limit(text) from public, anon;
grant execute on function public.claimshield_consume_rate_limit(text) to authenticated;

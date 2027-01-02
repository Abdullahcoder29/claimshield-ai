-- Monthly Free Pilot quotas, separate from the short-window abuse rate limits.
create table if not exists public.claimshield_monthly_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_month date not null,
  route text not null check (route in ('analyze', 'compare')),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_month, route)
);

alter table public.claimshield_monthly_usage enable row level security;
revoke all on public.claimshield_monthly_usage from public, anon, authenticated;
-- Usage is accessed only through the SECURITY DEFINER function below.

create or replace function public.claimshield_consume_monthly_usage(p_route text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_month date := date_trunc('month', now())::date;
  v_limit integer;
  v_count integer;
  v_reset timestamptz := (date_trunc('month', now()) + interval '1 month');
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  case p_route
    when 'analyze' then v_limit := 3;
    when 'compare' then v_limit := 2;
    else raise exception 'Unknown usage route' using errcode = '22023';
  end case;

  insert into public.claimshield_monthly_usage (user_id, usage_month, route, request_count)
  values (v_user_id, v_month, p_route, 1)
  on conflict (user_id, usage_month, route) do update
    set request_count = public.claimshield_monthly_usage.request_count + 1,
        updated_at = now()
    where public.claimshield_monthly_usage.request_count < v_limit
  returning request_count into v_count;

  if v_count is null then
    select request_count into v_count
    from public.claimshield_monthly_usage
    where user_id = v_user_id and usage_month = v_month and route = p_route;
    return jsonb_build_object(
      'allowed', false, 'used', coalesce(v_count, 0),
      'limit', v_limit, 'reset_at', v_reset
    );
  end if;

  return jsonb_build_object(
    'allowed', true, 'used', v_count,
    'limit', v_limit, 'reset_at', v_reset
  );
end;
$$;

revoke all on function public.claimshield_consume_monthly_usage(text) from public, anon;
grant execute on function public.claimshield_consume_monthly_usage(text) to authenticated;


create or replace function public.claimshield_get_monthly_usage()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_month date := date_trunc('month', now())::date;
  v_analyze integer := 0;
  v_compare integer := 0;
  v_reset timestamptz := (date_trunc('month', now()) + interval '1 month');
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select coalesce(max(request_count) filter (where route = 'analyze'), 0),
         coalesce(max(request_count) filter (where route = 'compare'), 0)
    into v_analyze, v_compare
  from public.claimshield_monthly_usage
  where user_id = v_user_id and usage_month = v_month;

  return jsonb_build_object(
    'analysis', jsonb_build_object('used', v_analyze, 'limit', 3),
    'comparison', jsonb_build_object('used', v_compare, 'limit', 2),
    'reset_at', v_reset
  );
end;
$$;

revoke all on function public.claimshield_get_monthly_usage() from public, anon;
grant execute on function public.claimshield_get_monthly_usage() to authenticated;

-- Enem: números gerais de estudo (dias estudados, total e melhor dia), no fuso do usuário
create function public.study_overview(tz text)
returns table (days_studied bigint, total_seconds bigint, best_day_seconds bigint)
language sql stable security invoker set search_path = '' as $$
  with days as (
    select (started_at at time zone tz)::date as day, sum(duration_seconds) as sec
    from public.study_sessions where user_id = (select auth.uid())
    group by 1
  )
  select
    (select count(*) from days where sec > 0),
    coalesce((select sum(sec) from days), 0)::bigint,
    coalesce((select max(sec) from days), 0)::bigint
$$;
revoke execute on function public.study_overview(text) from public, anon;
grant execute on function public.study_overview(text) to authenticated;

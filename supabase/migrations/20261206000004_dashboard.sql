-- Dashboard: totais por dia/matéria e sequência de dias, sempre no fuso do usuário

create function public.daily_totals(tz text, days int default 60)
returns table (day date, subject_id uuid, seconds bigint)
language sql stable security invoker set search_path = '' as $$
  select (s.started_at at time zone tz)::date, s.subject_id, sum(s.duration_seconds)::bigint
  from public.study_sessions s
  where s.user_id = (select auth.uid())
    and (s.started_at at time zone tz)::date >= (now() at time zone tz)::date - (least(greatest(days, 1), 400) - 1)
  group by 1, 2
$$;

-- Sequência atual (conta se estudou hoje ou ontem) e recorde
create function public.study_streak(tz text)
returns table (current_days int, best_days int)
language sql stable security invoker set search_path = '' as $$
  with d as (
    select distinct (s.started_at at time zone tz)::date as day
    from public.study_sessions s
    where s.user_id = (select auth.uid()) and s.duration_seconds > 0
  ),
  g as (select day, day - (row_number() over (order by day))::int as grp from d),
  runs as (select count(*)::int as n, max(day) as last_day from g group by grp)
  select
    coalesce((select n from runs where last_day >= (now() at time zone tz)::date - 1 order by last_day desc limit 1), 0),
    coalesce((select max(n) from runs), 0)
$$;

revoke execute on function public.daily_totals(text, int) from public, anon;
revoke execute on function public.study_streak(text) from public, anon;
grant execute on function public.daily_totals(text, int) to authenticated;
grant execute on function public.study_streak(text) to authenticated;

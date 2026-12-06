-- Cronograma: o bloco se repete toda semana; "done_on" guarda a data em que foi concluído
alter table public.schedule_blocks add column done_on date;

-- Total de segundos estudados por matéria (só do usuário logado)
create function public.subject_totals()
returns table (subject_id uuid, seconds bigint)
language sql stable security invoker set search_path = '' as $$
  select s.subject_id, coalesce(sum(s.duration_seconds), 0)::bigint
  from public.study_sessions s
  where s.user_id = (select auth.uid()) and s.subject_id is not null
  group by s.subject_id
$$;
revoke execute on function public.subject_totals() from public, anon;
grant execute on function public.subject_totals() to authenticated;

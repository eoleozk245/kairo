-- Metas, XP e Conquistas

-- XP: "ref" identifica de onde veio (ex.: capítulo, meta, conquista) e impede ganhar duas vezes
alter table public.xp_events add column ref text;
create unique index xp_events_user_ref_uniq on public.xp_events (user_id, ref) where ref is not null;

-- Metas: além de semana/mês/capítulos, existe a meta personalizada (progresso manual)
alter table public.goals drop constraint goals_type_check;
alter table public.goals add constraint goals_type_check check (type in ('daily', 'weekly', 'monthly', 'chapters', 'custom'));

-- Mais 16 conquistas (total de 24)
insert into public.achievements (id, title, description, icon, xp_reward, criteria_type, criteria_target, position) values
  ('first_session', 'Primeiro passo',        'Registrou a primeira sessão',     'timer',  20,  'total_sessions',  1,   9),
  ('night_owl',     'Coruja',                'Estudar depois das 22h',          'moon',   80,  'late_session',    1,   10),
  ('streak_3',      '3 dias seguidos',       'Começou o hábito',                'flame',  40,  'streak_days',     3,   11),
  ('streak_14',     '14 dias seguidos',      'Duas semanas sem faltar',         'flame',  150, 'streak_days',     14,  12),
  ('streak_60',     '60 dias seguidos',      'Dois meses de constância',        'flame',  600, 'streak_days',     60,  13),
  ('hours_10',      '10h estudadas',         'Soma de todas as matérias',       'trophy', 100, 'total_hours',     10,  14),
  ('hours_50',      '50h estudadas',         'Soma de todas as matérias',       'trophy', 250, 'total_hours',     50,  15),
  ('hours_250',     '250h estudadas',        'Soma de todas as matérias',       'trophy', 800, 'total_hours',     250, 16),
  ('session_2h',    'Foco profundo',         '2h seguidas em uma sessão',       'bolt',   100, 'session_minutes', 120, 17),
  ('day_2h',        'Dia produtivo',         '2h de estudo em um dia',          'bolt',   40,  'day_minutes',     120, 18),
  ('chapters_5',    '5 capítulos',           'Concluiu 5 capítulos',            'book',   120, 'chapters_done',   5,   19),
  ('chapters_25',   '25 capítulos',          'Concluiu 25 capítulos',           'book',   300, 'chapters_done',   25,  20),
  ('chapters_100',  '100 capítulos',         'Concluiu 100 capítulos',          'book',   600, 'chapters_done',   100, 21),
  ('pomodoro_10',   'Ciclos de foco',        '10 ciclos de Pomodoro',           'timer',  100, 'pomodoros',       10,  22),
  ('notes_10',      'Caderno cheio',         'Escreveu 10 anotações',           'note',   80,  'notes',           10,  23),
  ('goals_5',       'Mira certeira',         'Concluiu 5 metas',                'target', 120, 'goals_done',      5,   24);

-- Números para avaliar as conquistas (só do usuário logado)
create function public.achievement_stats(tz text)
returns table (
  total_seconds bigint, max_session_seconds bigint, max_day_seconds bigint,
  early_sessions bigint, late_sessions bigint, total_sessions bigint,
  pomodoros bigint, notes bigint, goals_done bigint, chapters_done bigint,
  perfect_mocks bigint, best_streak bigint
)
language sql stable security invoker set search_path = '' as $$
  with s as (
    select duration_seconds,
           (started_at at time zone tz)::date as day,
           extract(hour from started_at at time zone tz) as hr
    from public.study_sessions where user_id = (select auth.uid())
  ),
  days as (select day, sum(duration_seconds) as sec from s group by day),
  g as (select day, day - (row_number() over (order by day))::int as grp from days where sec > 0),
  runs as (select count(*) as n from g group by grp)
  select
    coalesce((select sum(duration_seconds) from s), 0)::bigint,
    coalesce((select max(duration_seconds) from s), 0)::bigint,
    coalesce((select max(sec) from days), 0)::bigint,
    (select count(*) from s where hr < 6),
    (select count(*) from s where hr >= 22),
    (select count(*) from s),
    (select count(*) from public.xp_events where user_id = (select auth.uid()) and reason = 'Ciclo de Pomodoro concluído'),
    (select count(*) from public.notes where user_id = (select auth.uid())),
    (select count(*) from public.goals where user_id = (select auth.uid()) and completed),
    coalesce((select sum(current_chapter) from public.subjects where user_id = (select auth.uid())), 0)::bigint,
    (select count(*) from public.enem_mocks where user_id = (select auth.uid()) and score >= 1000),
    coalesce((select max(n) from runs), 0)::bigint
$$;
revoke execute on function public.achievement_stats(text) from public, anon;
grant execute on function public.achievement_stats(text) to authenticated;

-- Kairo: tabelas, gatilhos e dados iniciais
-- (o RLS fica na migração seguinte, aplicada logo depois)

-- ---------- Perfil ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Estudante',
  daily_goal_minutes int not null default 120 check (daily_goal_minutes between 0 and 1440),
  weekly_goal_minutes int not null default 1200 check (weekly_goal_minutes >= 0),
  enem_date date,
  xp int not null default 0 check (xp >= 0),
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------- Matérias ----------
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  color text not null default '#34d399',
  total_chapters int not null default 0 check (total_chapters >= 0),
  current_chapter int not null default 0 check (current_chapter >= 0),
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Sessões de estudo ----------
create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds int not null default 0 check (duration_seconds >= 0),
  mode text not null default 'free' check (mode in ('pomodoro', 'free')),
  created_at timestamptz not null default now()
);

-- ---------- Cronograma (weekday: 0 = segunda ... 6 = domingo) ----------
create table public.schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  topic text not null default '',
  status text not null default 'planned' check (status in ('planned', 'in_progress', 'done')),
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

-- ---------- Anotações ----------
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null default '',
  content text not null default '',
  tags text[] not null default '{}',
  exercises jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Metas ----------
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  type text not null check (type in ('daily', 'weekly', 'monthly', 'chapters')),
  target numeric not null default 0 check (target >= 0),
  progress numeric not null default 0 check (progress >= 0),
  due_date date,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Conquistas (definições iguais para todos) ----------
create table public.achievements (
  id text primary key,
  title text not null,
  description text not null,
  icon text not null,
  xp_reward int not null default 0 check (xp_reward >= 0),
  criteria_type text not null,
  criteria_target int not null default 1,
  position int not null default 0
);

create table public.user_achievements (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

-- ---------- XP ----------
create table public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason text not null,
  points int not null,
  created_at timestamptz not null default now()
);

-- ---------- Simulados do Enem ----------
create table public.enem_mocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  mock_date date not null,
  score numeric,
  created_at timestamptz not null default now()
);

-- ---------- Índices ----------
create index subjects_user_idx on public.subjects (user_id);
create index study_sessions_user_started_idx on public.study_sessions (user_id, started_at desc);
create index study_sessions_subject_idx on public.study_sessions (subject_id);
create index schedule_blocks_user_idx on public.schedule_blocks (user_id, weekday);
create index schedule_blocks_subject_idx on public.schedule_blocks (subject_id);
create index notes_user_idx on public.notes (user_id, updated_at desc);
create index notes_subject_idx on public.notes (subject_id);
create index goals_user_idx on public.goals (user_id);
create index goals_subject_idx on public.goals (subject_id);
create index user_achievements_achievement_idx on public.user_achievements (achievement_id);
create index xp_events_user_idx on public.xp_events (user_id, created_at desc);
create index enem_mocks_user_idx on public.enem_mocks (user_id, mock_date);

-- ---------- Funções e gatilhos ----------
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger notes_set_updated_at before update on public.notes
  for each row execute function public.set_updated_at();

-- Quando alguém cria conta: cria o perfil e as 9 matérias do Enem
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Estudante'
    )
  );

  insert into public.subjects (user_id, name, color, total_chapters, position) values
    (new.id, 'Matemática', '#34d399', 24, 1),
    (new.id, 'Português', '#bef264', 20, 2),
    (new.id, 'Redação', '#2dd4bf', 12, 3),
    (new.id, 'Biologia', '#a7f3d0', 22, 4),
    (new.id, 'Física', '#86efac', 20, 5),
    (new.id, 'Química', '#99f6e4', 18, 6),
    (new.id, 'História', '#d9f99d', 16, 7),
    (new.id, 'Geografia', '#6ee7b7', 16, 8),
    (new.id, 'Filosofia e Sociologia', '#5eead4', 10, 9);

  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Cada evento de XP soma no total do perfil
create function public.apply_xp_event() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set xp = greatest(0, xp + new.points) where id = new.user_id;
  return new;
end $$;

create trigger xp_events_apply after insert on public.xp_events
  for each row execute function public.apply_xp_event();

-- Funções de gatilho não são chamadas por ninguém de fora
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.apply_xp_event() from public, anon, authenticated;

-- ---------- Conquistas iniciais ----------
insert into public.achievements (id, title, description, icon, xp_reward, criteria_type, criteria_target, position) values
  ('first_hour',   'Primeira hora',       '1h de estudo seguida',          'timer',    50,  'session_minutes', 60,  1),
  ('streak_7',     '7 dias seguidos',     'Estudou uma semana inteira',    'flame',    100, 'streak_days',     7,   2),
  ('marathon_4h',  'Maratona de 4h',      '4h de estudo em um dia',        'timer',    150, 'day_minutes',     240, 3),
  ('chapter_done', 'Capítulo concluído',  'Terminou um capítulo',          'book',     60,  'chapters_done',   1,   4),
  ('early_bird',   'Madrugador',          'Estudar antes das 6h',          'calendar', 80,  'early_session',   1,   5),
  ('streak_30',    '30 dias seguidos',    'Um mês sem faltar',             'flame',    300, 'streak_days',     30,  6),
  ('hours_100',    '100h estudadas',      'Soma de todas as matérias',     'trophy',   500, 'total_hours',     100, 7),
  ('perfect_mock', 'Simulado perfeito',   'Acertar tudo em um simulado',   'target',   200, 'perfect_mock',    1,   8);

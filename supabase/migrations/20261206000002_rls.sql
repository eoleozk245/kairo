-- Kairo: RLS (cada usuário só vê e altera as próprias linhas)

alter table public.profiles          enable row level security;
alter table public.subjects          enable row level security;
alter table public.study_sessions    enable row level security;
alter table public.schedule_blocks   enable row level security;
alter table public.notes             enable row level security;
alter table public.goals             enable row level security;
alter table public.achievements      enable row level security;
alter table public.user_achievements enable row level security;
alter table public.xp_events         enable row level security;
alter table public.enem_mocks        enable row level security;

-- Quem não está logado (anon) não acessa nada
revoke all on all tables in schema public from anon;

-- Perfil: só ler e editar o próprio. O XP só muda pelo gatilho de xp_events.
revoke insert, update, delete on public.profiles from authenticated;
grant update (name, daily_goal_minutes, weekly_goal_minutes, enem_date, preferences)
  on public.profiles to authenticated;

create policy "perfil: ler o próprio" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "perfil: editar o próprio" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Tabelas do usuário: tudo, mas só nas próprias linhas
create policy "matérias: só as minhas" on public.subjects
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "sessões: só as minhas" on public.study_sessions
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "cronograma: só os meus" on public.schedule_blocks
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "anotações: só as minhas" on public.notes
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "metas: só as minhas" on public.goals
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "simulados: só os meus" on public.enem_mocks
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- XP e conquistas do usuário: ler e registrar (sem editar nem apagar)
revoke update, delete on public.xp_events from authenticated;
revoke update, delete on public.user_achievements from authenticated;

create policy "xp: ler o meu" on public.xp_events
  for select to authenticated using (user_id = (select auth.uid()));
create policy "xp: registrar o meu" on public.xp_events
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "minhas conquistas: ler" on public.user_achievements
  for select to authenticated using (user_id = (select auth.uid()));
create policy "minhas conquistas: desbloquear" on public.user_achievements
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Definições das conquistas: todos os logados leem, ninguém altera pelo site
revoke insert, update, delete on public.achievements from authenticated;
create policy "conquistas: leitura" on public.achievements
  for select to authenticated using (true);

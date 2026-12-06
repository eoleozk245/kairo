-- Anotações: caixa de exemplo e caixa de dúvida
alter table public.notes
  add column example_title text not null default '',
  add column example_body text not null default '',
  add column doubt text not null default '';

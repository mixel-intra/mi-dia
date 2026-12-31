-- Conectar el calendario de cada quien (docs/02, sección 54; decisiones 277 a 280).
--
-- Una fila por cuenta conectada. `secret` es el permiso que dio Google, cifrado por el servidor con
-- una llave que no está en la base: quien lea esta tabla no puede usarlo. Las juntas no se guardan
-- aquí; se leen de Google cada vez.
create table public.calendar_accounts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.users(id) on delete cascade on update cascade,
  provider   text not null default 'google' check (provider in ('google')),
  email      text not null check (char_length(email) between 3 and 320),
  secret     text not null check (char_length(secret) between 1 and 8000),
  -- Google dejó de aceptar el permiso: hay que volver a conectarla.
  broken     boolean not null default false,
  -- La última que elegí para guardar lo que aparto; si no elegí, la primera que conecté.
  focus_at   timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, provider, email)
);
alter table public.calendar_accounts enable row level security;
revoke all on public.calendar_accounts from anon, authenticated;
grant select, insert, update, delete on public.calendar_accounts to authenticated;
create policy "mis calendarios conectados" on public.calendar_accounts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Dónde quedó en Google lo que aparté, y si allá ya tiene esta hora.
alter table public.focus_blocks
  add column account_id uuid references public.calendar_accounts(id) on delete set null,
  add column event_id   text check (event_id ~ '^[a-v0-9]{5,64}$'),
  add column synced     boolean not null default false;
create index focus_blocks_cuenta on public.focus_blocks (account_id) where account_id is not null;

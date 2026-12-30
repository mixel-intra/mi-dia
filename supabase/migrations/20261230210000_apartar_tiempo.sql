-- Apartar tiempo para un pendiente (docs/02, sección 54; decisiones 272 a 274).
--
-- Un rato por pendiente y por persona. El día y los minutos son los de su reloj, como las demás
-- fechas. Todavía no va a ningún calendario de fuera: eso llega con la conexión.
create table public.focus_blocks (
  task_id  uuid not null references public.tasks(id) on delete cascade,
  user_id  uuid not null default auth.uid() references public.users(id) on delete cascade on update cascade,
  day      date not null,
  from_min smallint not null check (from_min between 0 and 1439),
  to_min   smallint not null check (to_min between 1 and 1440),
  primary key (task_id, user_id),
  check (from_min < to_min)
);
create index focus_blocks_de on public.focus_blocks (user_id, day);
alter table public.focus_blocks enable row level security;
revoke all on public.focus_blocks from anon, authenticated;
grant select, insert, update, delete on public.focus_blocks to authenticated;

create policy "ver mi tiempo apartado" on public.focus_blocks for select to authenticated using (user_id = (select auth.uid()));
create policy "apartar para lo mío" on public.focus_blocks for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.tasks t where t.id = task_id and t.owner_id = (select auth.uid())));
create policy "mover mi tiempo apartado" on public.focus_blocks for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.tasks t where t.id = task_id and t.owner_id = (select auth.uid())));
create policy "quitar mi tiempo apartado" on public.focus_blocks for delete to authenticated using (user_id = (select auth.uid()));

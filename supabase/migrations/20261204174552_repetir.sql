-- Paquete 1, punto 6: «Repetir».
--
-- Una regla de repetición es de la persona, no de la ficha: guarda cuándo toca y lo que copia de
-- la ficha (título, notas y mi etiqueta). El día que toca, al abrir la app o al cambiar de día,
-- se crea sola una ficha nueva arriba de Hoy. Si la anterior sigue abierta, no se crea otra.
--
--   recurrences       las reglas de una persona.
--   task_recurrences  de qué regla mía es cada ficha: una por persona y ficha (igual que
--                     task_labels: al enviar la ficha, la regla no viaja).
--
-- Cuándo «toca» lo decide la app (src/lib/tablero/repetir.ts, con sus pruebas); aquí
-- public.crear_repetida hace el resto en una sola transacción, con el «hoy» de la base.

create table public.recurrences (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.users(id) on delete cascade,
  title       text not null check (length(btrim(title)) > 0),
  notes       text not null default '',
  label_id    uuid references public.labels(id) on delete set null,
  every       text not null check (every in ('day', 'week', 'month')),
  n           smallint not null default 1 check (n between 1 and 30),
  biz         boolean not null default false,            -- day: solo lunes a viernes; month con dom: si cae en fin de semana, al lunes
  days        smallint[] not null default '{}'           -- week: días de la semana (0 = domingo)
              check (days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  mk          text not null default 'dom' check (mk in ('dom', 'nth', 'lastbiz')),
  dom         smallint not null default 1 check (dom between 1 and 31),
  nth         smallint not null default 1 check (nth in (-1, 1, 2, 3, 4)),
  dow         smallint not null default 0 check (dow between 0 and 6),
  anchor_on   date not null,                             -- desde cuándo se cuentan los intervalos
  last_on     date default public.hoy(),                 -- último día en que se revisó
  created_at  timestamptz not null default now(),
  check (every <> 'week' or cardinality(days) > 0)
);
create index on public.recurrences (owner_id);

create table public.task_recurrences (
  task_id        uuid not null references public.tasks(id) on delete cascade,
  user_id        uuid not null references public.users(id) on delete cascade,
  recurrence_id  uuid not null references public.recurrences(id) on delete cascade,
  primary key (task_id, user_id)
);
create index on public.task_recurrences (recurrence_id);
create index on public.task_recurrences (user_id);

alter table public.recurrences      enable row level security;
alter table public.task_recurrences enable row level security;

-- ¿Esta regla es mía?
create function privado.es_mi_repeticion(p_regla uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.recurrences where id = p_regla and owner_id = (select auth.uid()))
$$;
revoke all on function privado.es_mi_repeticion(uuid) from public, anon;
grant execute on function privado.es_mi_repeticion(uuid) to authenticated, service_role;

-- Mis reglas: solo yo las veo, las creo, las cambio y las borro. La etiqueta que copian es mía.
revoke all on public.recurrences from anon, authenticated;
grant select, insert, delete on public.recurrences to authenticated;
grant update (title, notes, label_id, every, n, biz, days, mk, dom, nth, dow, anchor_on, last_on)
  on public.recurrences to authenticated;

create policy "ver mis repeticiones" on public.recurrences
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "crear mis repeticiones" on public.recurrences
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and (label_id is null or privado.es_mi_etiqueta(label_id)));
create policy "cambiar mis repeticiones" on public.recurrences
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and (label_id is null or privado.es_mi_etiqueta(label_id)));
create policy "borrar mis repeticiones" on public.recurrences
  for delete to authenticated using (owner_id = (select auth.uid()));

-- De qué regla mía es una ficha: la fila es mía, la regla es mía y la ficha está en mi tablero
-- o la envié yo.
revoke all on public.task_recurrences from anon, authenticated;
grant select, insert, update, delete on public.task_recurrences to authenticated;

create policy "ver mi repetición de cada ficha" on public.task_recurrences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "poner mi repetición a una ficha" on public.task_recurrences
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and privado.es_mi_repeticion(recurrence_id)
    and (privado.es_dueno(task_id) or privado.es_remitente(task_id)));
create policy "cambiar mi repetición de una ficha" on public.task_recurrences
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and privado.es_mi_repeticion(recurrence_id)
    and (privado.es_dueno(task_id) or privado.es_remitente(task_id)));
create policy "quitar mi repetición de una ficha" on public.task_recurrences
  for delete to authenticated using (user_id = (select auth.uid()));

-- ── Crear la ficha de hoy de una regla ─────────────────────────────
-- La app ya vio que la regla toca hoy. Aquí, con la regla bloqueada:
--   1. si ya se revisó hoy, nada (dos pestañas abiertas no crean dos fichas);
--   2. se marca como revisada hoy;
--   3. si su ficha anterior sigue abierta en mi tablero (fuera de Hecho), no se crea otra;
--   4. si no, nace una ficha arriba de Hoy con el título, las notas y la etiqueta de la regla,
--      y en su historial «Creada sola: cada sábado» (p_texto).
-- Regresa la ficha creada, o nada. Security invoker: la RLS decide (solo mis reglas y mi tablero).
create function public.crear_repetida(p_regla uuid, p_ficha uuid, p_texto text)
returns setof public.tasks
language plpgsql security invoker set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  v_hoy date := public.hoy();
  v_regla public.recurrences;
  v_tarea public.tasks;
  v_texto text := btrim(regexp_replace(coalesce(p_texto, ''), '\s+', ' ', 'g'));
begin
  select * into v_regla from public.recurrences where id = p_regla and owner_id = v_yo for update;
  if not found then
    raise exception 'No existe esa repetición' using errcode = 'P0002';
  end if;
  if v_regla.last_on is not distinct from v_hoy then
    return;
  end if;
  update public.recurrences set last_on = v_hoy where id = p_regla;

  if exists (
    select 1
      from public.task_recurrences tr
      join public.tasks t on t.id = tr.task_id
     where tr.recurrence_id = p_regla and tr.user_id = v_yo
       and t.owner_id = v_yo and t.col <> 'done') then
    return;
  end if;

  insert into public.tasks (id, workspace_id, owner_id, created_by, col, position, title, notes, since_on)
  select p_ficha, u.workspace_id, v_yo, v_yo, 'doing',
         coalesce((select min(position) from public.tasks where owner_id = v_yo and col = 'doing'), 1) - 1,
         v_regla.title, v_regla.notes, v_hoy
    from public.users u where u.id = v_yo
  returning * into v_tarea;

  insert into public.task_recurrences (task_id, user_id, recurrence_id) values (p_ficha, v_yo, p_regla);
  if v_regla.label_id is not null then
    insert into public.task_labels (task_id, user_id, label_id) values (p_ficha, v_yo, v_regla.label_id);
  end if;
  if v_texto <> '' then
    insert into public.task_log (task_id, kind, text, col, author_id)
    values (p_ficha, 'status', left(v_texto, 200), 'doing', v_yo);
  end if;
  return next v_tarea;
end;
$$;
revoke all on function public.crear_repetida(uuid, uuid, text) from public, anon;
grant execute on function public.crear_repetida(uuid, uuid, text) to authenticated, service_role;

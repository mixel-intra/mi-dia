-- Pedir visto bueno en lo propio (docs/02, sección 33; decisión 203).
-- Hasta ahora solo se podía pedir en algo que me enviaron: lo aprueba quien lo envió. En una ficha
-- mía no hay remitente, así que elijo a quién se lo pido (tasks.ok_by). Esa persona no recibe la
-- ficha en su tablero: le llega un aviso y la ve en su «Te toca» de Enviados mientras esté pendiente.

alter table public.tasks add column ok_by uuid references public.users (id) on delete set null;
comment on column public.tasks.ok_by is 'A quién le pedí el visto bueno de una ficha mía (sin remitente). Solo lo escriben las funciones.';

-- ── 1. Pedir ───────────────────────────────────────────────────────
drop function public.pedir_visto_bueno(uuid);
create function public.pedir_visto_bueno(p_tarea uuid, p_a uuid default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  v_tarea public.tasks%rowtype;
  v_quien uuid;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  select * into v_tarea from public.tasks where id = p_tarea and owner_id = v_yo for update;
  if not found then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if v_tarea.col <> 'done' then
    raise exception 'Primero ciérrala' using errcode = 'P0001';
  end if;
  if v_tarea.needs_ok and v_tarea.ok_at is null then
    return;
  end if;
  if v_tarea.sent_by is not null then
    -- Me la enviaron: lo aprueba quien la envió, se pida a quien se pida.
    v_quien := v_tarea.sent_by;
    update public.tasks set needs_ok = true, ok_at = null, archived_at = null, updated_at = now() where id = p_tarea;
  else
    if p_a is null or p_a = v_yo or not exists (
         select 1 from public.users a join public.users b on b.workspace_id = a.workspace_id
          where a.id = v_yo and b.id = p_a) then
      raise exception 'Esa persona no es de tu equipo' using errcode = '22023';
    end if;
    v_quien := p_a;
    update public.tasks set needs_ok = true, ok_at = null, ok_by = p_a, archived_at = null, updated_at = now() where id = p_tarea;
    -- Si antes se lo pedí a otra persona, sus avisos ya no aplican.
    delete from public.notifications where task_id = p_tarea and kind = 'done' and user_id <> p_a;
  end if;
  -- Que lo vea: su aviso de terminado vuelve a ser nuevo (o se crea si no está).
  if exists (select 1 from public.notifications where user_id = v_quien and task_id = p_tarea and kind = 'done') then
    update public.notifications set read_at = null, created_at = now(), actor_id = v_yo
     where id = (select id from public.notifications
                  where user_id = v_quien and task_id = p_tarea and kind = 'done'
                  order by created_at desc, id desc limit 1);
  else
    insert into public.notifications (user_id, kind, task_id, actor_id)
    values (v_quien, 'done', p_tarea, v_yo);
  end if;
end;
$$;
revoke all on function public.pedir_visto_bueno(uuid, uuid) from public, anon;
grant execute on function public.pedir_visto_bueno(uuid, uuid) to authenticated, service_role;

-- ── 2. Quién puede responder: quien la envió o a quien se le pidió ──
create or replace function privado.ficha_por_confirmar(p_tarea uuid)
returns public.tasks
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo    uuid := (select auth.uid());
  v_tarea public.tasks;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  select * into v_tarea from public.tasks where id = p_tarea for update;
  if not found or (v_tarea.sent_by is distinct from v_yo and v_tarea.ok_by is distinct from v_yo) then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if not v_tarea.needs_ok or v_tarea.ok_at is not null or v_tarea.col <> 'done' then
    raise exception 'Ese pendiente no espera tu visto bueno' using errcode = '55000';
  end if;
  return v_tarea;
end;
$$;

-- ── 3. Regresar ────────────────────────────────────────────────────
-- En lo enviado, igual que antes (el porqué va como comentario). En lo propio de otra persona no
-- hay conversación: el porqué queda como estatus de la ficha y en su historial, se le avisa, y la
-- petición se cierra (cuando la cierre otra vez, decide si la vuelve a pedir).
create or replace function public.regresar_ficha(p_tarea uuid, p_motivo text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo    uuid := (select auth.uid());
  v_tarea public.tasks := privado.ficha_por_confirmar(p_tarea);
  v_pos   double precision;
  v_motivo text := btrim(coalesce(p_motivo, ''));
  v_texto text;
begin
  if v_motivo = '' or length(v_motivo) > 500 then
    raise exception 'Di qué le falta (hasta 500 letras)' using errcode = '22023';
  end if;
  select coalesce(min(position), 0) - 1 into v_pos
    from public.tasks where owner_id = v_tarea.owner_id and col = 'doing';
  if v_tarea.sent_by is not distinct from v_yo then
    update public.tasks
       set col = 'doing', position = v_pos, prev_col = null, done_at = null, done_on = null,
           since_on = public.hoy(), updated_at = now()
     where id = p_tarea;
    insert into public.comments (task_id, author_id, kind, body)
    values (p_tarea, v_yo, 'message', v_motivo);
    return;
  end if;
  select split_part(u.name, ' ', 1) || ' lo regresó: ' || v_motivo into v_texto from public.users u where u.id = v_yo;
  update public.tasks
     set col = 'doing', position = v_pos, prev_col = null, done_at = null, done_on = null,
         since_on = public.hoy(), needs_ok = false, ok_by = null,
         status_text = v_texto, status_at = now(), updated_at = now()
   where id = p_tarea;
  insert into public.task_log (task_id, kind, text, col, author_id)
  values (p_tarea, 'status', v_texto, 'doing', v_yo);
  delete from public.notifications where user_id = v_yo and task_id = p_tarea;
  insert into public.notifications (user_id, kind, task_id, actor_id, body, to_col)
  values (v_tarea.owner_id, 'status', p_tarea, v_yo, v_motivo, 'doing');
end;
$$;

-- ── 4. Enviados: también lo que espera mi visto bueno sin ser mío ──
drop function public.enviados();
create function public.enviados()
returns table (
  id               uuid,
  owner_id         uuid,
  title            text,
  col              public.task_col,
  since_on         date,
  done_on          date,
  sent_at          timestamptz,
  status_text      text,
  status_at        timestamptz,
  progress         smallint,
  needs_ok         boolean,
  ok_at            timestamptz,
  progress_from    smallint,
  progress_from_on date,
  label_id         uuid,
  notes            text,
  due_on           date,
  pedida           boolean
)
language sql stable security definer set search_path = ''
as $$
  select t.id, t.owner_id, t.title, t.col, t.since_on, t.done_on, coalesce(t.sent_at, t.done_at, t.updated_at),
         t.status_text, t.status_at, t.progress, t.needs_ok, t.ok_at, t.progress_from, t.progress_from_on,
         tl.label_id, t.notes, t.due_on,
         t.sent_by is distinct from (select auth.uid()) as pedida
    from public.tasks t
    left join public.task_labels tl on tl.task_id = t.id and tl.user_id = (select auth.uid())
   where t.sent_by = (select auth.uid())
      or (t.ok_by = (select auth.uid()) and t.needs_ok and t.ok_at is null and t.col = 'done')
   order by 7 desc
$$;
revoke all on function public.enviados() from public, anon;
grant execute on function public.enviados() to authenticated, service_role;

-- ── 5. Avisos: «pide tu visto bueno» ───────────────────────────────
drop function public.mis_avisos();
create function public.mis_avisos()
returns table (
  id           uuid,
  kind         public.notif_kind,
  task_id      uuid,
  actor_id     uuid,
  body         text,
  to_col       public.task_col,
  created_at   timestamptz,
  titulo       text,
  falta_ok     boolean,
  leido        boolean,
  actor_nombre text,
  pedido       boolean
)
language sql stable security definer set search_path = ''
as $$
  with mios as (
    select n.id, n.kind, n.task_id, n.actor_id, n.body, n.to_col, n.created_at, t.title as titulo,
           (n.kind = 'done' and n.user_id in (t.sent_by, t.ok_by) and t.needs_ok and t.ok_at is null and t.col = 'done') as falta_ok,
           n.read_at is not null as visto,
           n.id = (select n2.id from public.notifications n2
                    where n2.user_id = n.user_id and n2.task_id = n.task_id and n2.kind = 'done'
                    order by n2.created_at desc, n2.id desc limit 1) as ultimo_hecho,
           u.name as actor_nombre,
           (t.ok_by is not null and t.ok_by = n.user_id) as pedido
      from public.notifications n
      join public.tasks t on t.id = n.task_id
      left join public.users u on u.id = n.actor_id
     where n.user_id = (select auth.uid())
       and (t.owner_id = n.user_id or t.sent_by = n.user_id or t.ok_by = n.user_id)
       and n.kind not in ('comment', 'reply')
  ), marcados as (
    select m.*, (m.visto and not (m.falta_ok and m.ultimo_hecho)) as leido from mios m
  ), contados as (
    select c.*, row_number() over (partition by c.leido order by c.created_at desc, c.id desc) as pos from marcados c
  )
  select c.id, c.kind, c.task_id, c.actor_id, c.body, c.to_col, c.created_at, c.titulo, c.falta_ok, c.leido,
         c.actor_nombre, c.pedido
    from contados c
   where not c.leido or c.pos <= 20
   order by c.created_at desc, c.id desc
$$;
revoke all on function public.mis_avisos() from public, anon;
grant execute on function public.mis_avisos() to authenticated, service_role;

-- ── 6. Lo que espera visto bueno no se archiva, sea de quien sea la petición ──
create or replace function public.archivar_hechas(p_todo boolean default false, p_ids uuid[] default null)
returns setof uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo   uuid := (select auth.uid());
  v_hoy  date := public.hoy();
  v_dias smallint;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if p_ids is not null then
    return query
      update public.tasks t
         set archived_at = now()
       where t.owner_id = v_yo and t.col = 'done' and t.archived_at is null and t.id = any (p_ids)
         and not (t.needs_ok and t.ok_at is null)
      returning t.id;
    return;
  end if;
  select archive_days into v_dias from public.users where id = v_yo;
  if not p_todo and coalesce(v_dias, 0) = 0 then
    return;
  end if;
  return query
    update public.tasks t
       set archived_at = now()
     where t.owner_id = v_yo
       and t.col = 'done'
       and t.archived_at is null
       and t.done_on is not null
       and not (t.needs_ok and t.ok_at is null)
       and (case when p_todo then t.done_on < v_hoy else t.done_on <= v_hoy - v_dias end)
    returning t.id;
end;
$$;

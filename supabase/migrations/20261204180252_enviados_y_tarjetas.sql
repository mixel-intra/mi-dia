-- Paquete 1, bloque 3 · Enviados y tarjetas (puntos 7, 8 y 9; docs/02, sección 19).
--
-- 7. Visto bueno: al enviar se puede pedir. Cuando la otra persona la cierra, el remitente
--    responde «Sí, quedó» (dar_visto_bueno) o «Regresarlo» (regresar_ficha: vuelve arriba del
--    Hoy de la otra persona, con un comentario). El aviso se queda hasta que responda.
-- 8. Eliminar una enviada: el remitente la borra del tablero de la otra persona
--    (eliminar_enviada), en cualquier columna.
-- 9. Avance desde la tarjeta: la primera vez que el avance cambia en el día se guarda dónde
--    estaba (progress_from, progress_from_on), para pintar la marca «Hoy: de 40% a 80%».
--
-- Lo que toca la ficha de otra persona va en funciones security definer que revisan quién
-- llama con auth.uid(): solo el remitente. No hay tablas nuevas.

-- ── 1. Columnas ────────────────────────────────────────────────────
alter table public.tasks
  add column needs_ok         boolean not null default false,   -- el remitente pidió su visto bueno
  add column ok_at            timestamptz,                      -- cuándo lo dio
  add column progress_from    smallint check (progress_from between 0 and 100),
  add column progress_from_on date,
  add constraint tasks_progress_from_completo
    check ((progress_from is null) = (progress_from_on is null));

-- cambiar_avance corre con los permisos de quien llama: necesita escribir el punto de partida.
-- El visto bueno no se edita directo: solo con las funciones de abajo.
grant update (progress_from, progress_from_on) on public.tasks to authenticated;

-- ── 2. Avance: el punto de partida del día ─────────────────────────
-- Igual que antes (20261202011359) y además: si es el primer cambio de hoy, guarda dónde estaba.
create or replace function public.cambiar_avance(p_tarea uuid, p_avance integer)
returns setof public.tasks
language plpgsql security invoker set search_path = ''
as $$
declare
  v_tarea public.tasks;
  v_sube  boolean;
  v_hoy   date := public.hoy();
begin
  if p_avance is not null and (p_avance < 0 or p_avance > 100 or p_avance % 5 <> 0) then
    raise exception 'El avance va de 0 a 100, en múltiplos de 5' using errcode = '22023';
  end if;
  select * into v_tarea from public.tasks where id = p_tarea for update;
  if not found then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if v_tarea.progress is not distinct from p_avance then
    return next v_tarea;
    return;
  end if;

  v_sube := p_avance is not null and p_avance > coalesce(v_tarea.progress, 0);
  update public.tasks
     set progress         = p_avance,
         progress_on      = case when p_avance is null then null
                                 when v_sube then v_hoy
                                 else progress_on end,
         progress_from    = case when progress_from_on is distinct from v_hoy
                                 then coalesce(v_tarea.progress, 0) else progress_from end,
         progress_from_on = v_hoy,
         updated_at       = now()
   where id = p_tarea
  returning * into v_tarea;

  if p_avance is not null then
    insert into public.task_log (task_id, kind, text, progress, col, author_id)
    values (p_tarea, 'progress', 'Avance ' || p_avance || '%', p_avance, v_tarea.col, (select auth.uid()));
  end if;
  if v_sube then
    insert into public.activity_days (user_id, local_day)
    values ((select auth.uid()), v_hoy)
    on conflict do nothing;
  end if;
  return next v_tarea;
end;
$$;

-- ── 3. Enviar, ahora con «Pedir mi visto bueno» ────────────────────
-- Se cambia la firma: la versión anterior de la app sigue llamando con dos datos y el tercero
-- queda en falso.
drop function public.enviar_ficha(uuid, uuid);
create function public.enviar_ficha(p_tarea uuid, p_para uuid, p_visto_bueno boolean default false)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo    uuid := (select auth.uid());
  v_tarea public.tasks;
  v_para  public.users;
  v_pos   double precision;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  select * into v_tarea from public.tasks where id = p_tarea for update;
  if not found or v_tarea.owner_id <> v_yo then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if v_tarea.sent_by is not null then
    raise exception 'Una ficha recibida no se puede reenviar' using errcode = '42501';
  end if;
  select * into v_para from public.users where id = p_para;
  if not found or v_para.workspace_id <> v_tarea.workspace_id or p_para = v_yo then
    raise exception 'Esa persona no es de tu equipo' using errcode = '42501';
  end if;

  select coalesce(min(position), 0) - 1 into v_pos
    from public.tasks where owner_id = p_para and col = 'inbox';

  update public.tasks
     set owner_id = p_para, col = 'inbox', position = v_pos,
         sent_by = v_yo, sent_at = now(), since_on = public.hoy(), is_new = true,
         prev_col = null, done_at = null, done_on = null,
         needs_ok = coalesce(p_visto_bueno, false), ok_at = null, updated_at = now()
   where id = p_tarea;

  delete from public.day_plan_items i
   using public.day_plans p
   where i.plan_id = p.id and p.user_id = v_yo and i.task_id = p_tarea;

  insert into public.sent_views (user_id, task_id, seen_col, seen_at)
  values (v_yo, p_tarea, 'inbox', now())
  on conflict (user_id, task_id) do update set seen_col = 'inbox', seen_at = now();
end;
$$;

-- Retirar: igual que antes y además se apaga el visto bueno (la ficha vuelve a ser solo mía).
create or replace function public.retirar_ficha(p_tarea uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo    uuid := (select auth.uid());
  v_tarea public.tasks;
  v_pos   double precision;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  select * into v_tarea from public.tasks where id = p_tarea for update;
  if not found or v_tarea.sent_by is distinct from v_yo then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if v_tarea.col <> 'inbox' then
    raise exception 'Ya la acomodó: no se puede retirar' using errcode = '55000';
  end if;

  select coalesce(min(position), 0) - 1 into v_pos
    from public.tasks where owner_id = v_yo and col = 'todo';

  update public.tasks
     set owner_id = v_yo, col = 'todo', position = v_pos,
         sent_by = null, sent_at = null, since_on = public.hoy(), is_new = false,
         needs_ok = false, ok_at = null, updated_at = now()
   where id = p_tarea;

  delete from public.comments      where task_id = p_tarea;
  delete from public.comment_reads where task_id = p_tarea;
  delete from public.nudges        where task_id = p_tarea;
  delete from public.sent_views    where task_id = p_tarea;
  delete from public.day_plan_items where task_id = p_tarea;
end;
$$;

-- ── 4. Visto bueno ─────────────────────────────────────────────────
-- Solo el remitente, solo si lo pidió, solo con la ficha en Hecho y una sola vez.
create function privado.ficha_por_confirmar(p_tarea uuid)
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
  if not found or v_tarea.sent_by is distinct from v_yo then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if not v_tarea.needs_ok or v_tarea.ok_at is not null or v_tarea.col <> 'done' then
    raise exception 'Ese pendiente no espera tu visto bueno' using errcode = '55000';
  end if;
  return v_tarea;
end;
$$;
revoke all on function privado.ficha_por_confirmar(uuid) from public;

-- «Sí, quedó»: se marca, el aviso pasa a visto y queda una línea en el historial de la ficha.
create function public.dar_visto_bueno(p_tarea uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo    uuid := (select auth.uid());
  v_tarea public.tasks := privado.ficha_por_confirmar(p_tarea);
begin
  update public.tasks set ok_at = now(), updated_at = now() where id = p_tarea;
  update public.notifications set read_at = now()
   where user_id = v_yo and task_id = p_tarea and kind = 'done' and read_at is null;
  insert into public.task_log (task_id, kind, text, col, author_id)
  select p_tarea, 'status', split_part(u.name, ' ', 1) || ' dio el visto bueno', v_tarea.col, v_yo
    from public.users u where u.id = v_yo;
end;
$$;

-- «Regresarlo»: vuelve arriba del Hoy de la otra persona, con el porqué como comentario (es
-- obligatorio decir qué le falta). El visto bueno sigue pedido: cuando la cierre otra vez, se
-- pregunta de nuevo.
create function public.regresar_ficha(p_tarea uuid, p_motivo text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo    uuid := (select auth.uid());
  v_tarea public.tasks := privado.ficha_por_confirmar(p_tarea);
  v_pos   double precision;
  v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if v_motivo = '' or length(v_motivo) > 500 then
    raise exception 'Di qué le falta (hasta 500 letras)' using errcode = '22023';
  end if;
  select coalesce(min(position), 0) - 1 into v_pos
    from public.tasks where owner_id = v_tarea.owner_id and col = 'doing';
  update public.tasks
     set col = 'doing', position = v_pos, prev_col = null, done_at = null, done_on = null,
         since_on = public.hoy(), updated_at = now()
   where id = p_tarea;
  insert into public.comments (task_id, author_id, kind, body)
  values (p_tarea, v_yo, 'message', v_motivo);
end;
$$;

-- ── 5. Eliminar una enviada ────────────────────────────────────────
-- El remitente la borra del tablero de la otra persona, esté donde esté. Con la ficha se van su
-- conversación, sus toques y sus avisos (on delete cascade).
create function public.eliminar_enviada(p_tarea uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  delete from public.tasks where id = p_tarea and sent_by = v_yo;
  if not found then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.enviar_ficha(uuid, uuid, boolean), public.dar_visto_bueno(uuid),
  public.regresar_ficha(uuid, text), public.eliminar_enviada(uuid) from public, anon;
grant execute on function public.enviar_ficha(uuid, uuid, boolean), public.dar_visto_bueno(uuid),
  public.regresar_ficha(uuid, text), public.eliminar_enviada(uuid) to authenticated, service_role;

-- ── 6. La campana ──────────────────────────────────────────────────
-- Igual que antes (20261202015418) con un cambio: si quien mueve la ficha es el remitente
-- («Regresarlo»), no se le avisa de su propio movimiento.
create or replace function privado.avisar_por_ficha()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    if new.sent_by is not null and new.col = 'inbox' and new.sent_at is distinct from old.sent_at then
      insert into public.notifications (user_id, kind, task_id, actor_id)
      values (new.owner_id, 'new', new.id, new.sent_by);
    end if;
    if new.sent_by is null and old.sent_by is not null then
      delete from public.notifications where task_id = new.id;
    end if;
    return new;
  end if;

  if new.sent_by is null or old.col = new.col then
    return new;
  end if;

  -- La regresó el remitente: lo que tenía pendiente de ver de ese pendiente ya no aplica.
  if (select auth.uid()) is not distinct from new.sent_by then
    update public.notifications set read_at = now()
     where user_id = new.sent_by and task_id = new.id and kind in ('status', 'done') and read_at is null;
    return new;
  end if;

  update public.notifications set read_at = now()
   where user_id = new.owner_id and task_id = new.id and kind = 'new' and read_at is null;

  delete from public.notifications
   where user_id = new.sent_by and task_id = new.id and kind in ('status', 'done') and read_at is null;
  if new.col = 'done' then
    insert into public.notifications (user_id, kind, task_id, actor_id)
    values (new.sent_by, 'done', new.id, new.owner_id);
  elsif new.col <> 'inbox' then
    insert into public.notifications (user_id, kind, task_id, actor_id, to_col)
    values (new.sent_by, 'status', new.id, new.owner_id, new.col);
  end if;
  return new;
end;
$$;

-- Mis avisos: el de «falta tu visto bueno» se queda aunque ya se haya visto, hasta responder.
drop function public.mis_avisos();
create function public.mis_avisos()
returns table (
  id         uuid,
  kind       public.notif_kind,
  task_id    uuid,
  actor_id   uuid,
  body       text,
  to_col     public.task_col,
  created_at timestamptz,
  titulo     text,
  falta_ok   boolean
)
language sql stable security definer set search_path = ''
as $$
  select n.id, n.kind, n.task_id, n.actor_id, n.body, n.to_col, n.created_at, t.title,
         (n.kind = 'done' and t.sent_by = n.user_id and t.needs_ok and t.ok_at is null and t.col = 'done')
    from public.notifications n
    join public.tasks t on t.id = n.task_id
   where n.user_id = (select auth.uid())
     and (t.owner_id = n.user_id or t.sent_by = n.user_id)
     and (n.read_at is null
          or (n.kind = 'done' and t.sent_by = n.user_id and t.needs_ok and t.ok_at is null and t.col = 'done'
              and n.id = (select n2.id from public.notifications n2
                           where n2.user_id = n.user_id and n2.task_id = n.task_id and n2.kind = 'done'
                           order by n2.created_at desc, n2.id desc limit 1)))
   order by n.created_at desc
$$;
revoke all on function public.mis_avisos() from public, anon;
grant execute on function public.mis_avisos() to authenticated, service_role;

-- ── 7. Lo que el remitente ve de lo que envió ──────────────────────
-- Además: si pidió visto bueno, si ya lo dio y el punto de partida del avance de hoy.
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
  progress_from_on date
)
language sql stable security definer set search_path = ''
as $$
  select t.id, t.owner_id, t.title, t.col, t.since_on, t.done_on, t.sent_at,
         t.status_text, t.status_at, t.progress, t.needs_ok, t.ok_at, t.progress_from, t.progress_from_on
    from public.tasks t
   where t.sent_by = (select auth.uid())
   order by t.sent_at desc
$$;
revoke all on function public.enviados() from public, anon;
grant execute on function public.enviados() to authenticated, service_role;

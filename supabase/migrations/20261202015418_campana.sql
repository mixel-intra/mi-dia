-- Fase 5 · Campana (docs/04-notificaciones.md).
--
-- Cada aviso es una fila de public.notifications, creada por la operación que lo origina, con
-- triggers. Así no depende de quién llame ni de cómo:
--   new     → al destinatario, cuando le llega un pendiente (enviar_ficha cambia el dueño).
--   status  → al remitente, cuando el destinatario lo pasa a otra columna que no sea Hecho.
--   done    → al remitente, cuando el destinatario lo pasa a Hecho.
--   comment → al destinatario, cuando el remitente escribe.
--   reply   → al remitente, cuando el destinatario escribe.
--   nudge   → al destinatario, cuando le dan un toque.
-- Sin duplicados: un solo status/done vivo y un solo comment/reply vivo por pendiente (el
-- nuevo reemplaza al que no se ha visto). Retirar borra los avisos de ese pendiente.
-- Lo que se da por visto (abrir la ficha, la conversación o Enviados) lo marcan las acciones
-- de servidor con la política «marcar mis avisos como vistos» de la Fase 1.
-- Ni el avance ni el estatus de texto generan aviso (docs/04, «Lo que NO genera aviso»).

-- ── 1. Lo que pasa con la ficha: enviar, retirar, mover ────────────
create function privado.avisar_por_ficha()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    -- Enviar (enviar_ficha pone sent_at): le llega al nuevo dueño. Si solo cambió el id de la
    -- persona (entró por primera vez y su id provisional pasó a todas sus filas), no es un envío.
    if new.sent_by is not null and new.col = 'inbox' and new.sent_at is distinct from old.sent_at then
      insert into public.notifications (user_id, kind, task_id, actor_id)
      values (new.owner_id, 'new', new.id, new.sent_by);
    end if;
    -- Retirar: ya no hay nada que avisar de este envío.
    if new.sent_by is null and old.sent_by is not null then
      delete from public.notifications where task_id = new.id;
    end if;
    return new;
  end if;

  if new.sent_by is null or old.col = new.col then
    return new;
  end if;

  -- El destinatario la movió: «te envió un pendiente» queda visto.
  update public.notifications set read_at = now()
   where user_id = new.owner_id and task_id = new.id and kind = 'new' and read_at is null;

  -- Al remitente: el último cambio reemplaza al anterior que no ha visto.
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

create trigger avisar_por_ficha
  after update of owner_id, col on public.tasks
  for each row execute function privado.avisar_por_ficha();

-- ── 2. Mensajes: comment al destinatario, reply al remitente ───────
create function privado.avisar_por_mensaje()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_dueno     uuid;
  v_remitente uuid;
  v_para      uuid;
  v_tipo      public.notif_kind;
begin
  if new.kind <> 'message' then
    return new;
  end if;
  select owner_id, sent_by into v_dueno, v_remitente from public.tasks where id = new.task_id;
  if v_remitente is null then
    return new;
  end if;
  if new.author_id = v_remitente then
    v_para := v_dueno;
    v_tipo := 'comment';
  elsif new.author_id = v_dueno then
    v_para := v_remitente;
    v_tipo := 'reply';
  else
    return new;
  end if;
  -- Un solo aviso vivo por pendiente: muestra el último mensaje.
  delete from public.notifications
   where user_id = v_para and task_id = new.task_id and kind = v_tipo and read_at is null;
  insert into public.notifications (user_id, kind, task_id, actor_id, body)
  values (v_para, v_tipo, new.task_id, new.author_id, new.body);
  return new;
end;
$$;

create trigger avisar_por_mensaje
  after insert on public.comments
  for each row execute function privado.avisar_por_mensaje();

-- ── 3. El toque ────────────────────────────────────────────────────
create function privado.avisar_por_toque()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, kind, task_id, actor_id)
  values (new.to_user, 'nudge', new.task_id, new.from_user);
  return new;
end;
$$;

create trigger avisar_por_toque
  after insert on public.nudges
  for each row execute function privado.avisar_por_toque();

revoke all on function privado.avisar_por_ficha(), privado.avisar_por_mensaje(), privado.avisar_por_toque() from public;

-- ── 4. Mis avisos sin ver, con el título del pendiente ─────────────
-- El remitente no puede leer la fila del otro (decisión 71); el título de lo que envió sí
-- lo puede ver (enviados()). Solo avisos de pendientes donde soy dueño o remitente.
create function public.mis_avisos()
returns table (
  id         uuid,
  kind       public.notif_kind,
  task_id    uuid,
  actor_id   uuid,
  body       text,
  to_col     public.task_col,
  created_at timestamptz,
  titulo     text
)
language sql stable security definer set search_path = ''
as $$
  select n.id, n.kind, n.task_id, n.actor_id, n.body, n.to_col, n.created_at, t.title
    from public.notifications n
    join public.tasks t on t.id = n.task_id
   where n.user_id = (select auth.uid())
     and n.read_at is null
     and (t.owner_id = n.user_id or t.sent_by = n.user_id)
   order by n.created_at desc
$$;

revoke all on function public.mis_avisos() from public, anon;
grant execute on function public.mis_avisos() to authenticated, service_role;

-- ── 5. Tiempo real ─────────────────────────────────────────────────
-- Cada quien recibe solo sus avisos (RLS «ver mis avisos»). Al remitente esto también le
-- avisa que algo que envió cambió de columna (decisión 93).
alter publication supabase_realtime add table public.notifications;

-- Notificaciones del sistema, en la Mac y en el teléfono (docs/02, sección 42; decisiones 238 a 240).
--
-- push_devices: los equipos donde cada quien las prendió. push_queue: lo que falta mandar. Lo llenan
-- los mismos hechos que ya crean avisos y mensajes, y lo recoge el servidor con la sesión de quien lo
-- provocó. Aquí no se manda nada: la llave que firma los envíos vive en el servidor, no en la base.
create table public.push_devices (
  -- Solo servicios de notificaciones conocidos: el servidor le escribe a esta dirección.
  endpoint   text primary key check (length(endpoint) <= 1000 and endpoint ~
    '^https://(fcm\.googleapis\.com|[a-z0-9-]+\.google\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com)/'),
  user_id    uuid not null references public.users (id) on delete cascade on update cascade,
  p256dh     text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth       text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  created_at timestamptz not null default now()
);
create index push_devices_user_idx on public.push_devices (user_id);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from anon, authenticated;

create table public.push_queue (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users (id) on delete cascade on update cascade,
  actor_id        uuid not null references public.users (id) on delete cascade on update cascade,
  notification_id uuid references public.notifications (id) on delete cascade,
  comment_id      uuid references public.comments (id) on delete cascade,
  created_at      timestamptz not null default now(),
  check (num_nonnulls(notification_id, comment_id) = 1)
);
create index push_queue_actor_idx on public.push_queue (actor_id, created_at);
alter table public.push_queue enable row level security;
revoke all on public.push_queue from anon, authenticated;

-- ── 1. Qué se manda ────────────────────────────────────────────────
-- Solo lo que le toca a la otra persona: algo nuevo, algo que urge, algo que espera su visto bueno,
-- algo que le regresaron y los mensajes. Que alguien mueva o termine una ficha se queda en Avisos.
create function privado.notificar_aviso()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  -- Volver a pedir el visto bueno revive el aviso que ya estaba; marcarlo leído no avisa.
  if tg_op = 'UPDATE' and (new.read_at is not null or new.created_at is not distinct from old.created_at) then
    return new;
  end if;
  if new.actor_id is null or new.actor_id = new.user_id
     or not exists (select 1 from public.push_devices d where d.user_id = new.user_id) then
    return new;
  end if;
  if new.kind in ('new', 'nudge')
     or (new.kind = 'status' and new.body is not null)
     or (new.kind = 'done' and exists (
           select 1 from public.tasks t where t.id = new.task_id and t.needs_ok and t.ok_at is null)) then
    insert into public.push_queue (user_id, actor_id, notification_id) values (new.user_id, new.actor_id, new.id);
  end if;
  return new;
end;
$$;
create trigger notificar_aviso after insert or update of created_at on public.notifications
  for each row execute function privado.notificar_aviso();

create function privado.notificar_mensaje()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_para uuid := new.to_user;
begin
  if new.kind <> 'message' then
    return new;
  end if;
  if v_para is null then
    select case new.author_id when t.sent_by then t.owner_id when t.owner_id then t.sent_by end into v_para
      from public.tasks t where t.id = new.task_id;
  end if;
  if v_para is not null and v_para <> new.author_id
     and exists (select 1 from public.push_devices d where d.user_id = v_para) then
    insert into public.push_queue (user_id, actor_id, comment_id) values (v_para, new.author_id, new.id);
  end if;
  return new;
end;
$$;
create trigger notificar_mensaje after insert on public.comments
  for each row execute function privado.notificar_mensaje();
revoke all on function privado.notificar_aviso(), privado.notificar_mensaje() from public;

-- ── 2. Prender y apagar en este equipo ─────────────────────────────
create function public.recibir_notificaciones(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  -- El equipo es de quien entró al último: si alguien más usa este navegador, ya no le llega a otro.
  insert into public.push_devices (endpoint, user_id, p256dh, auth) values (p_endpoint, v_yo, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = v_yo, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  delete from public.push_devices d
   where d.user_id = v_yo
     and d.endpoint not in (select x.endpoint from public.push_devices x where x.user_id = v_yo
                             order by x.created_at desc, x.endpoint limit 10);
end;
$$;

-- La llama quien apaga su equipo y el servidor cuando el servicio dice que ese equipo ya no existe.
-- La dirección es larga y al azar: conocerla es lo que da permiso.
create function public.olvidar_equipo(p_endpoint text)
returns void
language sql security definer set search_path = ''
as $$
  delete from public.push_devices where endpoint = p_endpoint and (select auth.uid()) is not null
$$;

-- ── 3. Recoger lo que provoqué ─────────────────────────────────────
-- Cada cosa sale una sola vez. Lo de hace más de 10 minutos ya no se manda: queda en la app.
create function public.recoger_notificaciones()
returns table (
  endpoint text, p256dh text, auth text,
  clase text, quien text, persona_id uuid, ficha_id uuid, titulo text, texto text
)
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  return query
    with tomadas as (
      delete from public.push_queue q where q.actor_id = (select auth.uid()) returning q.*
    )
    select d.endpoint, d.p256dh, d.auth,
           case when c.id is not null then 'mensaje'
                when n.kind = 'new' then 'nuevo'
                when n.kind = 'nudge' then 'urge'
                when n.kind = 'done' then 'visto'
                else 'regreso' end,
           u.name, q.actor_id, coalesce(c.task_id, n.task_id), t.title, coalesce(c.body, n.body)
      from tomadas q
      join public.push_devices d on d.user_id = q.user_id
      join public.users u on u.id = q.actor_id
      left join public.comments c on c.id = q.comment_id
      left join public.notifications n on n.id = q.notification_id
      left join public.tasks t on t.id = coalesce(c.task_id, n.task_id)
     where q.created_at > now() - interval '10 minutes'
     order by q.created_at, q.id;
end;
$$;

revoke all on function public.recibir_notificaciones(text, text, text), public.olvidar_equipo(text),
  public.recoger_notificaciones() from public, anon;
grant execute on function public.recibir_notificaciones(text, text, text), public.olvidar_equipo(text),
  public.recoger_notificaciones() to authenticated;

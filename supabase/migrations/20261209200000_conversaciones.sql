-- Conversaciones (docs/02, sección 30; decisiones 193 a 195).
--
-- 1. «Te toca»: una conversación me toca cuando su último mensaje es de la otra persona y no la
--    he despachado. Si el último es mío, espero a la otra persona (hasta que la despache).
-- 2. Despachar: «no necesita respuesta». Vuelve si escriben otra vez.
-- 3. Pedir visto bueno desde quien recibe: cerré algo que no lo pedía y quiero que me lo aprueben.

-- ── 1. Hasta dónde despaché ────────────────────────────────────────
alter table public.comment_reads add column cleared_at timestamptz;

-- ── 2. Mis conversaciones ──────────────────────────────────────────
-- Una fila por ficha enviada en la que participo y que tiene al menos un mensaje. Las que me
-- tocan, todas; las que esperan a la otra persona, solo las de los últimos 30 días.
create function public.mis_conversaciones()
returns table (
  task_id     uuid,
  titulo      text,
  otro_id     uuid,
  otro_nombre text,
  enviada     boolean,
  autor_id    uuid,
  body        text,
  created_at  timestamptz,
  segundos    smallint,
  te_toca     boolean
)
language sql stable security definer set search_path = ''
as $$
  with yo as (select (select auth.uid()) as id),
  hilos as (
    select t.id as task_id, t.title as titulo,
           case when t.sent_by = yo.id then t.owner_id else t.sent_by end as otro_id,
           t.sent_by = yo.id as enviada,
           c.id as comment_id, c.author_id, c.body, c.created_at,
           yo.id as yo_id
      from yo
      join public.tasks t on t.sent_by is not null and (t.owner_id = yo.id or t.sent_by = yo.id)
      join lateral (
        select m.id, m.author_id, m.body, m.created_at
          from public.comments m
         where m.task_id = t.id and m.kind = 'message'
         order by m.created_at desc, m.id desc
         limit 1
      ) c on true
  )
  select h.task_id, h.titulo, h.otro_id, u.name, h.enviada, h.author_id, h.body, h.created_at,
         v.seconds::smallint,
         (h.author_id <> h.yo_id and (mio.cleared_at is null or mio.cleared_at < h.created_at)) as te_toca
    from hilos h
    left join public.users u on u.id = h.otro_id
    left join public.voice_notes v on v.comment_id = h.comment_id
    left join public.comment_reads mio on mio.task_id = h.task_id and mio.user_id = h.yo_id
    left join public.comment_reads suyo on suyo.task_id = h.task_id and suyo.user_id = h.otro_id
   where (h.author_id <> h.yo_id and (mio.cleared_at is null or mio.cleared_at < h.created_at))
      or (h.author_id = h.yo_id
          and (suyo.cleared_at is null or suyo.cleared_at < h.created_at)
          and h.created_at > now() - interval '30 days')
   order by h.created_at desc
$$;
revoke all on function public.mis_conversaciones() from public, anon;
grant execute on function public.mis_conversaciones() to authenticated, service_role;

-- ── 3. Despachar una conversación ──────────────────────────────────
create function public.despachar_conversacion(p_tarea uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if not exists (select 1 from public.tasks t
                  where t.id = p_tarea and t.sent_by is not null and (t.owner_id = v_yo or t.sent_by = v_yo)) then
    raise exception 'No existe esa conversación' using errcode = 'P0002';
  end if;
  insert into public.comment_reads (task_id, user_id, last_read_at, cleared_at)
  values (p_tarea, v_yo, now(), now())
  on conflict (task_id, user_id) do update set last_read_at = now(), cleared_at = now();
  -- Sus avisos de mensajes ya no aplican.
  update public.notifications set read_at = now()
   where user_id = v_yo and task_id = p_tarea and kind in ('comment', 'reply') and read_at is null;
end;
$$;
revoke all on function public.despachar_conversacion(uuid) from public, anon;
grant execute on function public.despachar_conversacion(uuid) to authenticated, service_role;

-- ── 4. Pedir visto bueno desde quien recibe ────────────────────────
-- Solo sobre algo que me enviaron, que ya cerré y que no lo pedía. Desde ahí es igual que si lo
-- hubiera pedido el remitente: su aviso de terminado dice «falta tu visto bueno» y la tarjeta
-- queda «En espera».
create function public.pedir_visto_bueno(p_tarea uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  v_tarea public.tasks%rowtype;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  select * into v_tarea from public.tasks where id = p_tarea and owner_id = v_yo for update;
  if not found or v_tarea.sent_by is null then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if v_tarea.col <> 'done' then
    raise exception 'Primero ciérrala' using errcode = 'P0001';
  end if;
  if v_tarea.needs_ok and v_tarea.ok_at is null then
    return;
  end if;
  update public.tasks set needs_ok = true, ok_at = null, archived_at = null, updated_at = now() where id = p_tarea;
  -- Que el remitente lo vea: su aviso de terminado vuelve a ser nuevo (o se crea si ya no está).
  if exists (select 1 from public.notifications where user_id = v_tarea.sent_by and task_id = p_tarea and kind = 'done') then
    update public.notifications set read_at = null, created_at = now()
     where id = (select id from public.notifications
                  where user_id = v_tarea.sent_by and task_id = p_tarea and kind = 'done'
                  order by created_at desc, id desc limit 1);
  else
    insert into public.notifications (user_id, kind, task_id, actor_id)
    values (v_tarea.sent_by, 'done', p_tarea, v_yo);
  end if;
end;
$$;
revoke all on function public.pedir_visto_bueno(uuid) from public, anon;
grant execute on function public.pedir_visto_bueno(uuid) to authenticated, service_role;

-- ── 5. «Visto»: hasta dónde leyó la otra persona ───────────────────
-- comment_reads es de cada quien (RLS); esto solo dice la hora, y solo a quien es parte.
create function public.visto_hasta(p_tarea uuid)
returns timestamptz
language sql stable security definer set search_path = ''
as $$
  select r.last_read_at
    from public.tasks t
    join public.comment_reads r
      on r.task_id = t.id
     and r.user_id = case when t.owner_id = (select auth.uid()) then t.sent_by else t.owner_id end
   where t.id = p_tarea
     and t.sent_by is not null
     and (select auth.uid()) in (t.owner_id, t.sent_by)
$$;
revoke all on function public.visto_hasta(uuid) from public, anon;
grant execute on function public.visto_hasta(uuid) to authenticated, service_role;

-- ── 6. Los mensajes ya no van en la campana (decisión 197) ─────────
-- Viven en Conversaciones. Igual que la anterior, sin 'comment' ni 'reply'.
create or replace function public.mis_avisos()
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
  actor_nombre text
)
language sql stable security definer set search_path = ''
as $$
  with mios as (
    select n.id, n.kind, n.task_id, n.actor_id, n.body, n.to_col, n.created_at, t.title as titulo,
           (n.kind = 'done' and t.sent_by = n.user_id and t.needs_ok and t.ok_at is null and t.col = 'done') as falta_ok,
           n.read_at is not null as visto,
           n.id = (select n2.id from public.notifications n2
                    where n2.user_id = n.user_id and n2.task_id = n.task_id and n2.kind = 'done'
                    order by n2.created_at desc, n2.id desc limit 1) as ultimo_hecho,
           u.name as actor_nombre
      from public.notifications n
      join public.tasks t on t.id = n.task_id
      left join public.users u on u.id = n.actor_id
     where n.user_id = (select auth.uid())
       and (t.owner_id = n.user_id or t.sent_by = n.user_id)
       and n.kind not in ('comment', 'reply')
  ), marcados as (
    select m.*, (m.visto and not (m.falta_ok and m.ultimo_hecho)) as leido from mios m
  ), contados as (
    select c.*, row_number() over (partition by c.leido order by c.created_at desc, c.id desc) as pos from marcados c
  )
  select c.id, c.kind, c.task_id, c.actor_id, c.body, c.to_col, c.created_at, c.titulo, c.falta_ok, c.leido,
         c.actor_nombre
    from contados c
   where not c.leido or c.pos <= 20
   order by c.created_at desc, c.id desc
$$;

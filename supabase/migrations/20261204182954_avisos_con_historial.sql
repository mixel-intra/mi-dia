-- Paquete 1, punto 11 · Avisos con historial (docs/04-notificaciones.md).
--
-- Antes, un aviso visto dejaba de salir. Ahora se conserva: public.mis_avisos() regresa los
-- nuevos (como siempre) y, además, hasta 20 ya leídos, de la más reciente a la más vieja, con
-- la columna `leido`. La fila ya existía (read_at): nada se borra al leer.
-- Cada persona guarda 40 avisos a lo mucho: al llegar uno nuevo se borran los leídos más viejos.

-- ── 1. Buscar el historial de una persona sin recorrer toda la tabla ──
create index notifications_historial_idx on public.notifications (user_id, created_at desc);

-- ── 2. Tope de 40 por persona: se van los leídos más viejos (un aviso nuevo nunca se borra) ──
create function privado.podar_avisos()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.notifications n
   where n.user_id = new.user_id
     and n.read_at is not null
     and n.id not in (select m.id from public.notifications m
                       where m.user_id = new.user_id
                       order by m.created_at desc, m.id desc
                       limit 40);
  return null;
end;
$$;

create trigger podar_avisos
  after insert on public.notifications
  for each row execute function privado.podar_avisos();
revoke all on function privado.podar_avisos() from public;

-- ── 3. Mis avisos: los nuevos y hasta 20 ya leídos ─────────────────
-- «Falta tu visto bueno» sigue siendo nuevo hasta que respondo, aunque ya lo haya visto.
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
  falta_ok   boolean,
  leido      boolean
)
language sql stable security definer set search_path = ''
as $$
  with mios as (
    select n.id, n.kind, n.task_id, n.actor_id, n.body, n.to_col, n.created_at, t.title as titulo,
           (n.kind = 'done' and t.sent_by = n.user_id and t.needs_ok and t.ok_at is null and t.col = 'done') as falta_ok,
           n.read_at is not null as visto,
           n.id = (select n2.id from public.notifications n2
                    where n2.user_id = n.user_id and n2.task_id = n.task_id and n2.kind = 'done'
                    order by n2.created_at desc, n2.id desc limit 1) as ultimo_hecho
      from public.notifications n
      join public.tasks t on t.id = n.task_id
     where n.user_id = (select auth.uid())
       and (t.owner_id = n.user_id or t.sent_by = n.user_id)
  ), marcados as (
    select m.*, (m.visto and not (m.falta_ok and m.ultimo_hecho)) as leido from mios m
  ), contados as (
    select c.*, row_number() over (partition by c.leido order by c.created_at desc, c.id desc) as pos from marcados c
  )
  select c.id, c.kind, c.task_id, c.actor_id, c.body, c.to_col, c.created_at, c.titulo, c.falta_ok, c.leido
    from contados c
   where not c.leido or c.pos <= 20
   order by c.created_at desc, c.id desc
$$;
revoke all on function public.mis_avisos() from public, anon;
grant execute on function public.mis_avisos() to authenticated, service_role;

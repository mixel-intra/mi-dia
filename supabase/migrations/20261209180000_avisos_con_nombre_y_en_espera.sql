-- Ajustes del 9 dic (docs/02, sección 29).
--
-- 1. El aviso trae el nombre de quien lo provocó. La página lo buscaba en su lista del equipo, y
--    si esa persona entró por primera vez después de abrirla (su id cambia al entrar), el aviso
--    salía sin nombre: « terminó un pendiente tuyo».
-- 2. Lo que cerré y espera el visto bueno de quien me lo envió no se va al archivo: sigue a la
--    vista, «En espera», hasta que responda.

-- ── 1. Mis avisos, con el nombre del actor ─────────────────────────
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
revoke all on function public.mis_avisos() from public, anon;
grant execute on function public.mis_avisos() to authenticated, service_role;

-- ── 2. Lo que espera visto bueno no se archiva ─────────────────────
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
         and not (t.sent_by is not null and t.needs_ok and t.ok_at is null)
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
       and not (t.sent_by is not null and t.needs_ok and t.ok_at is null)
       and (case when p_todo then t.done_on < v_hoy else t.done_on <= v_hoy - v_dias end)
    returning t.id;
end;
$$;
revoke all on function public.archivar_hechas(boolean, uuid[]) from public, anon;
grant execute on function public.archivar_hechas(boolean, uuid[]) to authenticated, service_role;

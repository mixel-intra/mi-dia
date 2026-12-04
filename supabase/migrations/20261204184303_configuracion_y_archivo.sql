-- Paquete 1, puntos 12 y 13 · Configuración y archivo.
--
-- 1. El perfil de cada persona: puesto, estado corto, foto y a los cuántos días se archiva lo hecho.
-- 2. El archivo: una ficha hecha puede salir del tablero sin borrarse (tasks.archived_at).
--    Se archiva sola al abrir la app (según users.archive_days) o a mano desde la columna Hecho
--    (todo menos lo cerrado hoy, que es la cuenta del día). El buscador la encuentra y la regresa.
-- 3. El icono de una etiqueta solo puede ser uno de los de la app.

-- ── 1. Perfil ──────────────────────────────────────────────────────
alter table public.users
  add column role         text     not null default '' check (length(role) <= 40),
  add column status       text     not null default '' check (length(status) <= 60),
  -- La foto, recortada a cuadro de 192 px en el navegador, como data URL (unos 10 a 20 KB).
  add column photo        text     check (photo is null or (photo like 'data:image/jpeg;base64,%' and length(photo) <= 120000)),
  -- 0 = nunca.
  add column archive_days smallint not null default 7 check (archive_days in (0, 3, 7, 14, 30));

-- De su fila, cada quien cambia la vista y su perfil (la política «cambiar mi vista» ya limita a la fila propia).
grant update (role, status, photo, archive_days) on public.users to authenticated;

-- ── 2. Archivo ─────────────────────────────────────────────────────
alter table public.tasks
  add column archived_at timestamptz,
  add constraint tasks_archivo_solo_hecho check (archived_at is null or col = 'done');
create index tasks_archivo_idx on public.tasks (owner_id, archived_at desc) where archived_at is not null;

-- Si una ficha archivada sale de Hecho (quien la envió la regresa), vuelve al tablero.
create function privado.sacar_del_archivo()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.col <> 'done' then
    new.archived_at := null;
  end if;
  return new;
end;
$$;
revoke all on function privado.sacar_del_archivo() from public;

create trigger sacar_del_archivo
  before update of col on public.tasks
  for each row execute function privado.sacar_del_archivo();

-- Archiva mis fichas hechas y regresa sus ids.
--   p_ids (rehacer lo deshecho): exactamente esas, si son mías y están en Hecho.
--   p_todo = false (al abrir la app): las que llevan en Hecho los días de mi configuración o más.
--   p_todo = true  (a mano): todas menos las cerradas hoy.
create function public.archivar_hechas(p_todo boolean default false, p_ids uuid[] default null)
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
       and (case when p_todo then t.done_on < v_hoy else t.done_on <= v_hoy - v_dias end)
    returning t.id;
end;
$$;
revoke all on function public.archivar_hechas(boolean, uuid[]) from public, anon;
grant execute on function public.archivar_hechas(boolean, uuid[]) to authenticated, service_role;

-- Regresa a Hecho fichas mías del archivo (deshacer, o al tocarlas en el buscador).
create function public.desarchivar(p_ids uuid[])
returns setof uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  return query
    update public.tasks t
       set archived_at = null
     where t.owner_id = v_yo and t.id = any (p_ids) and t.archived_at is not null
    returning t.id;
end;
$$;
revoke all on function public.desarchivar(uuid[]) from public, anon;
grant execute on function public.desarchivar(uuid[]) to authenticated, service_role;

-- ── 3. Iconos de etiqueta ──────────────────────────────────────────
alter table public.labels
  add constraint labels_icono check (icon in ('', 'coin', 'user', 'mega', 'gear', 'star', 'bolt', 'heart', 'flag', 'ai'));

-- ── 4. Enviados: el buscador también busca por mi etiqueta ─────────
-- Mi etiqueta es mía aunque la ficha ya sea de otra persona. Las notas siguen sin salir de aquí.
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
  label_id         uuid
)
language sql stable security definer set search_path = ''
as $$
  select t.id, t.owner_id, t.title, t.col, t.since_on, t.done_on, t.sent_at,
         t.status_text, t.status_at, t.progress, t.needs_ok, t.ok_at, t.progress_from, t.progress_from_on,
         tl.label_id
    from public.tasks t
    left join public.task_labels tl on tl.task_id = t.id and tl.user_id = (select auth.uid())
   where t.sent_by = (select auth.uid())
   order by t.sent_at desc
$$;
revoke all on function public.enviados() from public, anon;
grant execute on function public.enviados() to authenticated, service_role;

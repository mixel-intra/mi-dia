-- Mi día · Fase 1: cuentas, equipo, «hoy» y permisos (1 dic 2026)
--
-- 1. El equipo: una sola fila, todos los de intralabs.ai (decisión 70).
-- 2. Al entrar por primera vez con Google se crea la fila de public.users con el mismo id
--    de auth.users, por un trigger (decisión 69). Se rellenan las cuentas que ya entraron.
-- 3. «Hoy» en la zona del usuario: public.hoy() (decisión 72). Las fechas *_on y local_day
--    la toman por defecto.
-- 4. Políticas RLS según docs/05-modelo-de-datos.md, sección Permisos (decisión 71):
--    cada quien solo ve su tablero; el remitente lee lo que envió con public.enviados().
--
-- Aquí NO hay datos de ejemplo: la base real empieza sin fichas. Los datos de ejemplo
-- viven solo en las pruebas en memoria (supabase/pruebas/datos-de-ejemplo.ts).

-- ── 1. El equipo ───────────────────────────────────────────────────
-- El dominio del correo decide a qué equipo entra cada cuenta.
alter table public.workspaces
  add column email_domain text unique check (email_domain = lower(email_domain));

insert into public.workspaces (name, email_domain, timezone)
values ('intra', 'intralabs.ai', 'America/Merida');

-- ── Ayudantes ──────────────────────────────────────────────────────
-- Viven en un esquema que la API no expone. Son security definer para que una política
-- pueda consultar otra tabla sin toparse con la RLS de esa tabla (y sin llamarse en círculo).
create schema privado;
grant usage on schema privado to authenticated, service_role;

-- Equipo de quien hace la consulta. Nulo si la cuenta no tiene fila (no es del equipo).
create function privado.mi_workspace()
returns uuid language sql stable security definer set search_path = ''
as $$
  select workspace_id from public.users where id = (select auth.uid())
$$;

-- Zona horaria de una persona: la suya, si no la del equipo, si no la de Mérida.
create function privado.zona_de(p_usuario uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select coalesce(u.timezone, w.timezone)
       from public.users u join public.workspaces w on w.id = u.workspace_id
      where u.id = p_usuario),
    'America/Merida')
$$;

-- ¿La ficha vive en mi tablero?
create function privado.es_dueno(p_task uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.tasks where id = p_task and owner_id = (select auth.uid()))
$$;

-- ¿Yo envié esta ficha?
create function privado.es_remitente(p_task uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.tasks where id = p_task and sent_by = (select auth.uid()))
$$;

-- ¿Estoy en la conversación de esta ficha? Solo existe en fichas enviadas, entre remitente y dueño.
create function privado.en_conversacion(p_task uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tasks
     where id = p_task and sent_by is not null
       and (owner_id = (select auth.uid()) or sent_by = (select auth.uid())))
$$;

-- ── 2. La fila de users al entrar por primera vez ──────────────────
-- Google manda el nombre en raw_user_meta_data (full_name o name). Si el correo no es de
-- un dominio con equipo, no se crea fila: esa cuenta no ve ni escribe nada.
create function privado.crear_persona()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_workspace uuid;
begin
  select id into v_workspace
    from public.workspaces
   where email_domain = lower(split_part(new.email, '@', 2));
  if v_workspace is null then
    return new;
  end if;

  insert into public.users (id, workspace_id, name, email)
  values (
    new.id,
    v_workspace,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
             nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
             split_part(new.email, '@', 1)),
    lower(new.email))
  on conflict (id) do nothing;
  return new;
end
$$;

create trigger crear_persona_al_entrar
  after insert on auth.users
  for each row execute function privado.crear_persona();

-- Las cuentas que entraron antes de esta migración.
insert into public.users (id, workspace_id, name, email)
select a.id,
       w.id,
       coalesce(nullif(btrim(a.raw_user_meta_data ->> 'full_name'), ''),
                nullif(btrim(a.raw_user_meta_data ->> 'name'), ''),
                split_part(a.email, '@', 1)),
       lower(a.email)
  from auth.users a
  join public.workspaces w on w.email_domain = lower(split_part(a.email, '@', 2))
on conflict (id) do nothing;

revoke all on all functions in schema privado from public;
grant execute on function privado.mi_workspace(), privado.zona_de(uuid), privado.es_dueno(uuid),
  privado.es_remitente(uuid), privado.en_conversacion(uuid) to authenticated, service_role;

-- ── 3. «Hoy» ───────────────────────────────────────────────────────
-- La regla única (docs/02, sección 0): la fecha de un instante en una zona IANA.
-- La app tiene la misma regla en src/lib/tiempo y las dos pasan los mismos casos.
create function public.dia_local(p_zona text, p_instante timestamptz)
returns date language sql immutable strict set search_path = ''
as $$
  select (p_instante at time zone p_zona)::date
$$;

-- Zona de quien consulta (la suya o la del equipo).
create function public.zona_horaria()
returns text language sql stable set search_path = ''
as $$
  select privado.zona_de((select auth.uid()))
$$;

-- Hoy de quien consulta. Todas las fechas que guarda el servidor salen de aquí.
create function public.hoy()
returns date language sql stable set search_path = ''
as $$
  select public.dia_local(privado.zona_de((select auth.uid())), now())
$$;

alter table public.tasks         alter column since_on  set default public.hoy();
alter table public.nudges        alter column local_day set default public.hoy();
alter table public.day_plans     alter column local_day set default public.hoy();
alter table public.activity_days alter column local_day set default public.hoy();
alter table public.task_events   alter column local_day set default public.hoy();

-- ── 4. Lo que el remitente puede leer de lo que envió ──────────────
-- docs/05, Permisos: título, columna, since_on, done_on, estatus y avance (la conversación
-- se lee de comments). Sin notas, etiqueta, prioridad, fecha ni historial del otro.
create function public.enviados()
returns table (
  id          uuid,
  owner_id    uuid,
  title       text,
  col         public.task_col,
  since_on    date,
  done_on     date,
  sent_at     timestamptz,
  status_text text,
  status_at   timestamptz,
  progress    smallint
)
language sql stable security definer set search_path = ''
as $$
  select t.id, t.owner_id, t.title, t.col, t.since_on, t.done_on, t.sent_at,
         t.status_text, t.status_at, t.progress
    from public.tasks t
   where t.sent_by = (select auth.uid())
   order by t.sent_at desc
$$;

revoke all on function public.dia_local(text, timestamptz), public.zona_horaria(), public.hoy(),
  public.enviados() from public, anon;
grant execute on function public.dia_local(text, timestamptz), public.zona_horaria(), public.hoy(),
  public.enviados() to authenticated, service_role;

-- ── 5. Políticas ───────────────────────────────────────────────────
-- Todas son para `authenticated`; `anon` no tiene ninguna, así que no ve nada.
-- En esta fase solo se abren escrituras que son edición propia. Lo que toca a otra persona
-- (enviar, retirar, comentar, dar un toque, empezar y cerrar el día) será una función de
-- servidor en su fase.

-- Equipo y personas
create policy "ver mi equipo" on public.workspaces
  for select to authenticated using (id = (select privado.mi_workspace()));

create policy "ver a mi equipo" on public.users
  for select to authenticated using (workspace_id = (select privado.mi_workspace()));
create policy "cambiar mi vista" on public.users
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- De su fila, cada quien solo cambia la vista (expandida o compacta).
revoke update on public.users from anon, authenticated;
grant update (view) on public.users to authenticated;

create policy "ver las etiquetas del equipo" on public.tags
  for select to authenticated using (workspace_id = (select privado.mi_workspace()));

-- Fichas: solo las de mi tablero
create policy "ver mis fichas" on public.tasks
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "crear en mi tablero" on public.tasks
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and created_by = (select auth.uid())
    and workspace_id = (select privado.mi_workspace())
    and sent_by is null and sent_at is null            -- nadie se inventa un remitente
    and (tag_id is null or exists (select 1 from public.tags t where t.id = tag_id)));
create policy "editar mis fichas" on public.tasks
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (tag_id is null or exists (select 1 from public.tags t where t.id = tag_id)));
create policy "borrar mis fichas" on public.tasks
  for delete to authenticated using (owner_id = (select auth.uid()));
-- Al editar no se cambia de dueño, de equipo ni de remitente: enviar y retirar serán
-- funciones de servidor (Fase 4).
revoke update on public.tasks from anon, authenticated;
grant update (col, position, title, notes, tag_id, priority, due_on, prev_col, done_at, done_on,
  since_on, is_new, status_text, status_at, progress, progress_on, updated_at)
  on public.tasks to authenticated;

-- Historial de estatus y avance: solo el dueño (el remitente ve el último estatus en enviados())
create policy "ver el historial de mis fichas" on public.task_log
  for select to authenticated using (privado.es_dueno(task_id));
create policy "agregar al historial de mis fichas" on public.task_log
  for insert to authenticated
  with check (author_id = (select auth.uid()) and privado.es_dueno(task_id));

-- Conversación: remitente y dueño de la ficha enviada
create policy "ver la conversación" on public.comments
  for select to authenticated using (privado.en_conversacion(task_id));

create policy "ver hasta dónde leí" on public.comment_reads
  for select to authenticated using (user_id = (select auth.uid()));
create policy "marcar como leído" on public.comment_reads
  for insert to authenticated
  with check (user_id = (select auth.uid()) and privado.en_conversacion(task_id));
create policy "actualizar hasta dónde leí" on public.comment_reads
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.comment_reads from anon, authenticated;
grant update (last_read_at) on public.comment_reads to authenticated;

-- Toques: los que di y los que me dieron
create policy "ver mis toques" on public.nudges
  for select to authenticated
  using (from_user = (select auth.uid()) or to_user = (select auth.uid()));

-- El día: plan, cierre y racha son de cada quien
create policy "ver mis planes" on public.day_plans
  for select to authenticated using (user_id = (select auth.uid()));
create policy "ver las fichas de mis planes" on public.day_plan_items
  for select to authenticated
  using (exists (select 1 from public.day_plans p where p.id = plan_id and p.user_id = (select auth.uid())));
create policy "ver mis días con actividad" on public.activity_days
  for select to authenticated using (user_id = (select auth.uid()));

-- Bitácora: lo que pasó en mis fichas y lo que hice yo
create policy "ver la bitácora de mis fichas" on public.task_events
  for select to authenticated
  using (actor_id = (select auth.uid()) or privado.es_dueno(task_id));

-- Campana: mis avisos; solo puedo marcarlos como vistos
create policy "ver mis avisos" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "marcar mis avisos como vistos" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Enviados: la última columna que vi de cada cosa que envié
create policy "ver lo que vi de mis enviados" on public.sent_views
  for select to authenticated using (user_id = (select auth.uid()));
create policy "guardar lo que vi de mis enviados" on public.sent_views
  for insert to authenticated
  with check (user_id = (select auth.uid()) and privado.es_remitente(task_id));
create policy "actualizar lo que vi de mis enviados" on public.sent_views
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and privado.es_remitente(task_id));
revoke update on public.sent_views from anon, authenticated;
grant update (seen_col, seen_at) on public.sent_views to authenticated;

-- Clientes (7 dic 2026, decisión 188).
--
-- Un catálogo corto del equipo: lo lleva el administrador y todos lo ven. Ponerle cliente a una
-- ficha es opcional. A diferencia de «Mi etiqueta», el cliente es de la ficha: viaja con ella
-- al enviarla y quien la tiene lo puede cambiar.
--
--   users.is_admin   quién lleva el catálogo. Nadie se lo pone solo: no está entre las columnas
--                    que cada quien puede cambiar de su fila.
--   clients          el catálogo del equipo.
--   tasks.client_id  el cliente de la ficha; si el cliente se borra, la ficha se queda sin él.

alter table public.users add column is_admin boolean not null default false;
update public.users set is_admin = true where email = 'eyder@intralabs.ai';

create table public.clients (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null default privado.mi_workspace() references public.workspaces(id) on delete cascade,
  name          text not null check (length(btrim(name)) between 1 and 40 and name = btrim(name)),
  created_at    timestamptz not null default now()
);
-- El equipo no repite cliente (sin importar mayúsculas).
create unique index clients_nombre_por_equipo on public.clients (workspace_id, lower(name));

alter table public.tasks add column client_id uuid references public.clients(id) on delete set null;
create index on public.tasks (client_id) where client_id is not null;

alter table public.clients enable row level security;

-- ¿Llevo el catálogo?
create function privado.soy_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select is_admin from public.users where id = (select auth.uid())), false)
$$;
revoke all on function privado.soy_admin() from public, anon;
grant execute on function privado.soy_admin() to authenticated, service_role;

-- Todos ven los clientes de su equipo; solo el administrador los crea, renombra y borra.
revoke all on public.clients from anon, authenticated;
grant select, insert, delete on public.clients to authenticated;
grant update (name) on public.clients to authenticated;

create policy "ver los clientes de mi equipo" on public.clients
  for select to authenticated using (workspace_id = (select privado.mi_workspace()));
create policy "el administrador crea clientes" on public.clients
  for insert to authenticated
  with check (workspace_id = (select privado.mi_workspace()) and (select privado.soy_admin()));
create policy "el administrador renombra clientes" on public.clients
  for update to authenticated
  using (workspace_id = (select privado.mi_workspace()) and (select privado.soy_admin()))
  with check (workspace_id = (select privado.mi_workspace()) and (select privado.soy_admin()));
create policy "el administrador borra clientes" on public.clients
  for delete to authenticated
  using (workspace_id = (select privado.mi_workspace()) and (select privado.soy_admin()));

-- El cliente de una ficha: lo pone quien la tiene, y solo uno del catálogo de su equipo
-- (la consulta de adentro pasa por la política de arriba).
grant update (client_id) on public.tasks to authenticated;

create policy "al crear, el cliente es de mi equipo" on public.tasks
  as restrictive for insert to authenticated
  with check (client_id is null or exists (select 1 from public.clients c where c.id = client_id));
create policy "al editar, el cliente es de mi equipo" on public.tasks
  as restrictive for update to authenticated
  with check (client_id is null or exists (select 1 from public.clients c where c.id = client_id));

-- Paquete 1, punto 5: «Mi etiqueta».
--
-- Las etiquetas dejan de ser cinco fijas del equipo y pasan a ser de cada persona: nadie ve las
-- de otro y al enviar una ficha la etiqueta no viaja. Cada quien le pone la suya a una ficha
-- (también el remitente a lo que envió, para buscarlo en Enviados).
--
--   labels       las etiquetas de una persona: nombre, color y, más adelante, un icono.
--   task_labels  qué etiqueta le puso cada persona a cada ficha: una por persona y ficha.
--
-- Se empieza de cero (decisión de Eyder, 4 dic 2026): nadie tiene etiquetas y ninguna ficha
-- trae etiqueta. `public.tags` y `tasks.tag_id` se quedan como están, sin usarse: la versión
-- anterior de la app todavía los lee durante los minutos que tarda en publicarse la nueva.
-- Lo mismo `tasks.priority` (punto 15): la app ya no la muestra ni la usa; el dato no se borra.

create table public.labels (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.users(id) on delete cascade,
  name        text not null check (length(btrim(name)) between 1 and 24 and name = btrim(name)),
  color       text not null check (color ~ '^#[0-9a-f]{6}$'),
  icon        text not null default '',                 -- vacío = un punto de color
  created_at  timestamptz not null default now()
);
-- Una persona no repite nombre (sin importar mayúsculas).
create unique index labels_nombre_por_persona on public.labels (owner_id, lower(name));

create table public.task_labels (
  task_id   uuid not null references public.tasks(id) on delete cascade,
  user_id   uuid not null references public.users(id) on delete cascade,
  label_id  uuid not null references public.labels(id) on delete cascade,
  primary key (task_id, user_id)
);
create index on public.task_labels (user_id);
create index on public.task_labels (label_id);

alter table public.labels      enable row level security;
alter table public.task_labels enable row level security;

-- ¿Esta etiqueta es mía?
create function privado.es_mi_etiqueta(p_label uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.labels where id = p_label and owner_id = (select auth.uid()))
$$;
revoke all on function privado.es_mi_etiqueta(uuid) from public, anon;
grant execute on function privado.es_mi_etiqueta(uuid) to authenticated, service_role;

-- Mis etiquetas: solo yo las veo, las creo, las cambio y las borro.
revoke all on public.labels from anon, authenticated;
grant select, insert, delete on public.labels to authenticated;
grant update (name, color, icon) on public.labels to authenticated;

create policy "ver mis etiquetas" on public.labels
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "crear mis etiquetas" on public.labels
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "cambiar mis etiquetas" on public.labels
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "borrar mis etiquetas" on public.labels
  for delete to authenticated using (owner_id = (select auth.uid()));

-- La etiqueta que le puse a una ficha: la fila es mía, la etiqueta es mía y la ficha está en
-- mi tablero o la envié yo. La de otra persona en la misma ficha no la veo.
revoke all on public.task_labels from anon, authenticated;
grant select, insert, update, delete on public.task_labels to authenticated;

create policy "ver mi etiqueta de cada ficha" on public.task_labels
  for select to authenticated using (user_id = (select auth.uid()));
create policy "poner mi etiqueta a una ficha" on public.task_labels
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and privado.es_mi_etiqueta(label_id)
    and (privado.es_dueno(task_id) or privado.es_remitente(task_id)));
create policy "cambiar mi etiqueta de una ficha" on public.task_labels
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and privado.es_mi_etiqueta(label_id)
    and (privado.es_dueno(task_id) or privado.es_remitente(task_id)));
create policy "quitar mi etiqueta de una ficha" on public.task_labels
  for delete to authenticated using (user_id = (select auth.uid()));

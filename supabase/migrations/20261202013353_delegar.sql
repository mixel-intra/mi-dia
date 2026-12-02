-- Fase 4 · Delegar (docs/02, secciones 3, 4 y 5; docs/05, sendTask, retractTask, addComment,
-- markRead, nudge, seeNudge, openTask, openSent).
--
-- Lo que toca a dos personas a la vez va en funciones de la base, en una sola transacción:
-- enviar (la ficha cambia de dueño), retirar (regresa al remitente) y dar un toque (toque +
-- línea en la conversación). Son security definer porque cambian columnas que nadie edita
-- directo (owner_id, sent_by, sent_at), pero cada una revisa quién llama con auth.uid():
-- solo el dueño envía una ficha propia, solo el remitente retira o da un toque.
-- Lo que es de una sola persona va con políticas RLS: escribir en la conversación, marcar lo
-- leído y ver un toque. Los días (since_on, local_day) los pone public.hoy() de quien actúa.

-- ── 1. Enviar ──────────────────────────────────────────────────────
-- La ficha deja mi tablero y aparece arriba del Recibidos del destinatario, marcada como nueva.
-- Queda quién la envió y cuándo. Si estaba en mi plan del día, sale del plan.
-- Una ficha recibida no se puede reenviar (B6).
create function public.enviar_ficha(p_tarea uuid, p_para uuid)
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
         prev_col = null, done_at = null, done_on = null, updated_at = now()
   where id = p_tarea;

  delete from public.day_plan_items i
   using public.day_plans p
   where i.plan_id = p.id and p.user_id = v_yo and i.task_id = p_tarea;

  -- Lo que el remitente ya «vio» de este envío: acaba de llegar a Recibidos.
  insert into public.sent_views (user_id, task_id, seen_col, seen_at)
  values (v_yo, p_tarea, 'inbox', now())
  on conflict (user_id, task_id) do update set seen_col = 'inbox', seen_at = now();
end;
$$;

-- ── 2. Retirar ─────────────────────────────────────────────────────
-- Solo mientras siga en Recibidos del otro. Vuelve arriba de mi Por hacer, sin remitente.
-- La conversación, los toques y lo leído de ese envío se borran: ya no hay con quién hablar
-- (decisión 94).
create function public.retirar_ficha(p_tarea uuid)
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
         sent_by = null, sent_at = null, since_on = public.hoy(), is_new = false, updated_at = now()
   where id = p_tarea;

  delete from public.comments      where task_id = p_tarea;
  delete from public.comment_reads where task_id = p_tarea;
  delete from public.nudges        where task_id = p_tarea;
  delete from public.sent_views    where task_id = p_tarea;
  delete from public.day_plan_items where task_id = p_tarea;
end;
$$;

-- ── 3. El toque («esto urge») ──────────────────────────────────────
-- Uno por pendiente por día (fecha local del remitente); el segundo se rechaza.
-- Deja una línea en la conversación que no cuenta como mensaje. No en Hecho.
create function public.dar_toque(p_tarea uuid)
returns void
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
  if v_tarea.col = 'done' then
    raise exception 'No se puede dar un toque a un pendiente en Hecho' using errcode = '55000';
  end if;

  insert into public.nudges (task_id, from_user, to_user, local_day)
  values (p_tarea, v_yo, v_tarea.owner_id, public.hoy())
  on conflict (task_id, from_user, local_day) do nothing;
  if not found then
    raise exception 'Ya diste un toque hoy a este pendiente' using errcode = '23505';
  end if;

  insert into public.comments (task_id, author_id, kind, body)
  values (p_tarea, v_yo, 'nudge', '');
end;
$$;

revoke all on function public.enviar_ficha(uuid, uuid), public.retirar_ficha(uuid), public.dar_toque(uuid)
  from public, anon;
grant execute on function public.enviar_ficha(uuid, uuid), public.retirar_ficha(uuid), public.dar_toque(uuid)
  to authenticated, service_role;

-- ── 4. «Urge» se apaga cuando la ficha cambia de columna ───────────
create function privado.apagar_toques()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.nudges set cleared_at = now() where task_id = new.id and cleared_at is null;
  return new;
end;
$$;
revoke all on function privado.apagar_toques() from public;

create trigger apagar_toques_al_cambiar_de_columna
  after update of col on public.tasks
  for each row when (old.col is distinct from new.col)
  execute function privado.apagar_toques();

-- ── 5. Conversación ────────────────────────────────────────────────
-- Remitente y dueño escriben en la conversación de una ficha enviada. Solo mensajes: la línea
-- del toque la pone dar_toque(). Nadie escribe a nombre de otro ni cambia la hora.
create policy "escribir en la conversación" on public.comments
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and kind = 'message'
    and length(btrim(body)) between 1 and 2000
    and privado.en_conversacion(task_id));
revoke insert, update, delete on public.comments from anon, authenticated;
grant insert (task_id, author_id, kind, body) on public.comments to authenticated;

-- ── 6. El destinatario ve el toque al abrir la ficha ───────────────
create policy "marcar mi toque como visto" on public.nudges
  for update to authenticated
  using (to_user = (select auth.uid())) with check (to_user = (select auth.uid()));
revoke insert, update, delete on public.nudges from anon, authenticated;
grant update (seen_at) on public.nudges to authenticated;

-- ── 7. Tiempo real ─────────────────────────────────────────────────
-- Supabase Realtime respeta la RLS: cada quien recibe solo los cambios que puede leer.
-- tasks: lo que llega a mi Recibidos. comments: la conversación (remitente y dueño).
-- nudges: los toques que di y los que me dieron.
alter publication supabase_realtime add table public.tasks, public.comments, public.nudges;

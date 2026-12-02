-- Fase 3 · Último estatus y avance (docs/02, secciones 6 y 7; docs/05, setStatus y setProgress).
--
-- Las columnas ya existen desde la primera migración (tasks.status_text, status_at, progress,
-- progress_on; task_log; activity_days). Aquí van dos funciones que hacen cada cambio completo
-- en una sola transacción: la ficha, su línea en el historial y, si el avance sube, el día con
-- actividad (para la racha de la Fase 6).
--
-- Son security invoker: corren con los permisos de quien llama, así que la RLS de la Fase 1
-- decide quién puede (solo el dueño de la ficha). La hora y el día los pone la base
-- (now() y public.hoy()), no el navegador. La misma regla vive en src/lib/tablero/reglas.ts
-- (cambiarEstatus, cambiarAvance) para pintar el cambio al instante; las dos pasan los mismos
-- casos (src/lib/tablero/reglas.test.ts y supabase/pruebas/estatus-y-avance.test.ts).

-- ── Último estatus ─────────────────────────────────────────────────
-- Reemplaza el estatus y lo agrega al historial con la columna donde estaba la ficha.
-- Se limpian los espacios repetidos. Vacío o igual al actual: no cambia nada
-- (no se puede dejar en blanco, solo reemplazar).
create function public.cambiar_estatus(p_tarea uuid, p_texto text)
returns setof public.tasks
language plpgsql security invoker set search_path = ''
as $$
declare
  v_texto text := btrim(regexp_replace(coalesce(p_texto, ''), '\s+', ' ', 'g'));
  v_tarea public.tasks;
begin
  select * into v_tarea from public.tasks where id = p_tarea for update;
  if not found then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if v_texto <> '' and v_texto is distinct from v_tarea.status_text then
    update public.tasks
       set status_text = v_texto, status_at = now(), updated_at = now()
     where id = p_tarea
    returning * into v_tarea;
    insert into public.task_log (task_id, kind, text, col, author_id)
    values (p_tarea, 'status', v_texto, v_tarea.col, (select auth.uid()));
  end if;
  return next v_tarea;
end;
$$;

-- ── Avance ─────────────────────────────────────────────────────────
-- Pone, cambia o quita (nulo) el avance: de 0 a 100, en múltiplos de 5.
-- Compara contra lo guardado (con la fila bloqueada), no contra lo que diga el navegador.
-- Si sube: progress_on = hoy y el día cuenta como trabajado. Subir de verdad: poner la barra
-- en 0% no cuenta (decisión 82). Si baja, progress_on se queda; al quitarlo se borra.
-- Cada cambio queda en el historial («Avance 55%»), menos quitarlo.
-- Llegar a 100% manda la ficha a Hecho: eso lo hace el tablero con el movimiento de siempre,
-- para que el aviso tenga «Deshacer».
create function public.cambiar_avance(p_tarea uuid, p_avance integer)
returns setof public.tasks
language plpgsql security invoker set search_path = ''
as $$
declare
  v_tarea public.tasks;
  v_sube boolean;
begin
  if p_avance is not null and (p_avance < 0 or p_avance > 100 or p_avance % 5 <> 0) then
    raise exception 'El avance va de 0 a 100, en múltiplos de 5' using errcode = '22023';
  end if;
  select * into v_tarea from public.tasks where id = p_tarea for update;
  if not found then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if v_tarea.progress is not distinct from p_avance then
    return next v_tarea;
    return;
  end if;

  v_sube := p_avance is not null and p_avance > coalesce(v_tarea.progress, 0);
  update public.tasks
     set progress    = p_avance,
         progress_on = case when p_avance is null then null
                            when v_sube then public.hoy()
                            else progress_on end,
         updated_at  = now()
   where id = p_tarea
  returning * into v_tarea;

  if p_avance is not null then
    insert into public.task_log (task_id, kind, text, progress, col, author_id)
    values (p_tarea, 'progress', 'Avance ' || p_avance || '%', p_avance, v_tarea.col, (select auth.uid()));
  end if;
  if v_sube then
    insert into public.activity_days (user_id, local_day)
    values ((select auth.uid()), public.hoy())
    on conflict do nothing;
  end if;
  return next v_tarea;
end;
$$;

revoke all on function public.cambiar_estatus(uuid, text), public.cambiar_avance(uuid, integer) from public, anon;
grant execute on function public.cambiar_estatus(uuid, text), public.cambiar_avance(uuid, integer)
  to authenticated, service_role;

-- ── Días con actividad ─────────────────────────────────────────────
-- Cada quien registra solo su propio día y solo el de hoy (lo hace cambiar_avance al subir).
create policy "registrar mi actividad de hoy" on public.activity_days
  for insert to authenticated
  with check (user_id = (select auth.uid()) and local_day = public.hoy());

-- Fase 6 · El día (docs/02, secciones 8 a 11; docs/05, startDay, dismissPlanPrompt, closeDay).
--
-- Empezar y cerrar el día tocan varias fichas y el plan a la vez: van en funciones de la base,
-- en una sola transacción, con el día y la hora del usuario (public.hoy() y su zona).
-- La racha sale de activity_days: el avance que sube ya lo registra cambiar_avance (Fase 3);
-- aquí se registra también el día en que se termina algo, con un trigger.

-- ── 1. Terminar algo cuenta para la racha ──────────────────────────
create function privado.actividad_al_terminar()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.col = 'done' and new.done_on is not null
     and (tg_op = 'INSERT' or old.col is distinct from 'done') then
    insert into public.activity_days (user_id, local_day)
    values (new.owner_id, new.done_on)
    on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function privado.actividad_al_terminar() from public;

create trigger actividad_al_terminar
  after insert or update of col on public.tasks
  for each row execute function privado.actividad_al_terminar();

-- ── 2. «Ahora no»: hoy ya se le abrió solo ─────────────────────────
create function public.posponer_dia()
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  insert into public.day_plans (user_id, local_day, prompted_at)
  values (v_yo, public.hoy(), now())
  on conflict (user_id, local_day) do update set prompted_at = coalesce(public.day_plans.prompted_at, now());
end;
$$;

-- ── 3. Empezar el día ──────────────────────────────────────────────
-- Lo elegido que estaba en Recibidos o Por hacer brinca al final de Hoy; lo de En revisión se
-- queda ahí (con la marca «Hoy»); lo que estaba en Hoy y no se eligió regresa arriba de Por
-- hacer. Se guarda el plan con lo elegido. Una vez al día.
create function public.empezar_dia(p_fichas uuid[])
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_yo         uuid := (select auth.uid());
  v_hoy        date := public.hoy();
  v_plan       uuid;
  v_pos        double precision;
  v_a_hoy      int := 0;
  v_regresaron int := 0;
  r            record;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if p_fichas is null or cardinality(p_fichas) = 0 then
    raise exception 'Elige al menos uno' using errcode = '22023';
  end if;
  if exists (select 1 from public.day_plans where user_id = v_yo and local_day = v_hoy and started_at is not null) then
    raise exception 'Ya empezaste tu día' using errcode = '55000';
  end if;
  if exists (
    select 1 from unnest(p_fichas) as f(id)
     where not exists (select 1 from public.tasks t where t.id = f.id and t.owner_id = v_yo and t.col <> 'done')
  ) then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;

  -- Lo elegido de Recibidos y Por hacer, al final de Hoy, en el orden en que se eligió.
  select coalesce(max(position), 0) into v_pos from public.tasks where owner_id = v_yo and col = 'doing';
  for r in
    select t.id from unnest(p_fichas) with ordinality as f(id, n)
      join public.tasks t on t.id = f.id
     where t.col in ('inbox', 'todo')
     order by f.n
  loop
    v_pos := v_pos + 1;
    update public.tasks
       set col = 'doing', position = v_pos, since_on = v_hoy, is_new = false, updated_at = now()
     where id = r.id;
    v_a_hoy := v_a_hoy + 1;
  end loop;

  -- Lo que estaba en Hoy y no se eligió, arriba de Por hacer (conservando su orden).
  select coalesce(min(position), 0) into v_pos from public.tasks where owner_id = v_yo and col = 'todo';
  for r in
    select id from public.tasks
     where owner_id = v_yo and col = 'doing' and not (id = any (p_fichas))
     order by position desc
  loop
    v_pos := v_pos - 1;
    update public.tasks
       set col = 'todo', position = v_pos, since_on = v_hoy, updated_at = now()
     where id = r.id;
    v_regresaron := v_regresaron + 1;
  end loop;

  insert into public.day_plans (user_id, local_day, prompted_at, started_at)
  values (v_yo, v_hoy, now(), now())
  on conflict (user_id, local_day)
    do update set started_at = now(), prompted_at = coalesce(public.day_plans.prompted_at, now())
  returning id into v_plan;
  insert into public.day_plan_items (plan_id, task_id)
  select v_plan, f.id from unnest(p_fichas) as f(id)
  on conflict do nothing;

  return jsonb_build_object('planeadas', cardinality(p_fichas), 'a_hoy', v_a_hoy, 'regresaron', v_regresaron);
end;
$$;

-- ── 4. Cerrar el día ───────────────────────────────────────────────
-- A partir de la hora de cierre del equipo (17:00) en la hora local, y solo con el día empezado.
-- Cada ficha del plan queda: hecha, avanzada (su avance subió hoy), «Mañana» (sale primero al
-- día siguiente) o «Después». Se guarda el resumen: planeadas, cerradas (hechas o avanzadas)
-- y fuera del plan (terminadas hoy que no estaban en el plan).
create function public.cerrar_dia(p_manana uuid[])
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_yo      uuid := (select auth.uid());
  v_hoy     date := public.hoy();
  v_plan    public.day_plans;
  v_cierre  time;
  v_planeadas int;
  v_cerradas  int;
  v_fuera     int;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  select * into v_plan from public.day_plans
   where user_id = v_yo and local_day = v_hoy and started_at is not null and closed_at is null
   for update;
  if not found then
    raise exception 'No hay un día empezado sin cerrar' using errcode = '55000';
  end if;
  select w.close_from into v_cierre
    from public.users u join public.workspaces w on w.id = u.workspace_id where u.id = v_yo;
  if (now() at time zone privado.zona_de(v_yo))::time < coalesce(v_cierre, time '17:00') then
    raise exception 'El día se cierra a partir de las 17:00' using errcode = '55000';
  end if;

  -- Lo no terminado puede ir a «Mañana» aunque haya avanzado hoy (cuenta como cerrado en el
  -- marcador, pero vuelve a salir primero mañana).
  update public.day_plan_items i
     set outcome = case
       when t.col = 'done' then 'done'::public.plan_outcome
       when t.id = any (coalesce(p_manana, '{}')) then 'carry'::public.plan_outcome
       when t.progress_on = v_hoy then 'progressed'::public.plan_outcome
       else 'later'::public.plan_outcome
     end
    from public.tasks t
   where t.id = i.task_id and i.plan_id = v_plan.id;

  -- Una ficha del plan cuenta si está en Hecho o si su avance subió hoy (docs/02, sección 9).
  select count(*), count(*) filter (where t.col = 'done' or t.progress_on = v_hoy)
    into v_planeadas, v_cerradas
    from public.day_plan_items i join public.tasks t on t.id = i.task_id
   where i.plan_id = v_plan.id;
  select count(*) into v_fuera
    from public.tasks t
   where t.owner_id = v_yo and t.col = 'done' and t.done_on = v_hoy
     and not exists (select 1 from public.day_plan_items i where i.plan_id = v_plan.id and i.task_id = t.id);

  update public.day_plans
     set closed_at = now(), planned = v_planeadas, done = v_cerradas, extra = v_fuera
   where id = v_plan.id;

  return jsonb_build_object('planeadas', v_planeadas, 'cerradas', v_cerradas, 'fuera', v_fuera);
end;
$$;

revoke all on function public.posponer_dia(), public.empezar_dia(uuid[]), public.cerrar_dia(uuid[]) from public, anon;
grant execute on function public.posponer_dia(), public.empezar_dia(uuid[]), public.cerrar_dia(uuid[])
  to authenticated, service_role;

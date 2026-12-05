-- Paquete 1, punto 14 · Cierre del día y cuenta (docs/02, sección 21).
--
-- 1. Qué cuenta para el día: una ficha del plan cuenta si está en Hecho, si su avance subió hoy
--    o si hoy pasó a En revisión (antes solo las dos primeras). cerrar_dia guarda el resumen
--    con esa cuenta.
-- 2. «Plan cumplido · adelantar algo»: con el día empezado y sin cerrar, adelantar_dia vuelve a
--    armar el plan: lo elegido de Recibidos o Por hacer entra a Hoy, lo de Hoy que no se eligió
--    regresa a Por hacer y sale del plan, y lo que ya se cerró se queda en la cuenta.

-- ── 1. Cerrar el día: también cuenta lo que hoy pasó a En revisión ──
create or replace function public.cerrar_dia(p_manana uuid[])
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

  update public.day_plan_items i
     set outcome = case
       when t.col = 'done' then 'done'::public.plan_outcome
       when t.id = any (coalesce(p_manana, '{}')) then 'carry'::public.plan_outcome
       when t.progress_on = v_hoy or (t.col = 'review' and t.since_on = v_hoy) then 'progressed'::public.plan_outcome
       else 'later'::public.plan_outcome
     end
    from public.tasks t
   where t.id = i.task_id and i.plan_id = v_plan.id;

  select count(*),
         count(*) filter (where t.col = 'done' or t.progress_on = v_hoy or (t.col = 'review' and t.since_on = v_hoy))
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

-- ── 2. Adelantar algo: agregar al plan de un día ya empezado ───────
create function public.adelantar_dia(p_fichas uuid[])
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_yo         uuid := (select auth.uid());
  v_hoy        date := public.hoy();
  v_plan       uuid;
  v_pos        double precision;
  v_a_hoy      int := 0;
  v_regresaron int := 0;
  v_planeadas  int;
  r            record;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if p_fichas is null or cardinality(p_fichas) = 0 then
    raise exception 'Elige al menos uno' using errcode = '22023';
  end if;
  select id into v_plan from public.day_plans
   where user_id = v_yo and local_day = v_hoy and started_at is not null and closed_at is null
   for update;
  if not found then
    raise exception 'No hay un día empezado sin cerrar' using errcode = '55000';
  end if;
  if exists (
    select 1 from unnest(p_fichas) as f(id)
     where not exists (select 1 from public.tasks t where t.id = f.id and t.owner_id = v_yo and t.col <> 'done')
  ) then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;

  -- Sale del plan lo que sigue abierto en Hoy o en Por hacer y no se eligió; lo que ya se
  -- cerró, avanzó o está en revisión se queda en la cuenta.
  delete from public.day_plan_items i
   using public.tasks t
   where i.plan_id = v_plan and t.id = i.task_id
     and t.col in ('doing', 'todo', 'inbox') and not (t.id = any (p_fichas));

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

  insert into public.day_plan_items (plan_id, task_id)
  select v_plan, f.id from unnest(p_fichas) as f(id)
  on conflict do nothing;

  select count(*) into v_planeadas from public.day_plan_items where plan_id = v_plan;
  return jsonb_build_object('planeadas', v_planeadas, 'a_hoy', v_a_hoy, 'regresaron', v_regresaron);
end;
$$;

revoke all on function public.adelantar_dia(uuid[]) from public, anon;
grant execute on function public.adelantar_dia(uuid[]) to authenticated, service_role;

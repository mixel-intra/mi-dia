-- Horario de las notificaciones (docs/02, sección 43; decisión 242). Es de la persona, no del
-- equipo: vale igual en su Mac y en su teléfono. Sin renglón, a cualquier hora.
create table public.push_hours (
  user_id    uuid primary key references public.users (id) on delete cascade on update cascade,
  -- 0 = domingo … 6 = sábado, como en las repeticiones.
  days       smallint[] not null check (cardinality(days) between 1 and 7 and days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  from_time  time not null,
  to_time    time not null check (to_time <> from_time)
);
alter table public.push_hours enable row level security;
revoke all on public.push_hours from anon, authenticated;
grant select, insert, update, delete on public.push_hours to authenticated;
create policy "mi horario" on public.push_hours for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ¿A esa persona se le puede avisar en ese momento? Con la hora de su zona. Si termina antes de lo
-- que empieza (22:00 a 6:00), pasa la medianoche y la madrugada cuenta como del día en que empezó.
create function privado.en_su_horario(p_persona uuid, p_cuando timestamptz)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select case
             when h.from_time < h.to_time then l.hora >= h.from_time and l.hora < h.to_time and l.dia = any (h.days)
             else (l.hora >= h.from_time and l.dia = any (h.days))
               or (l.hora < h.to_time and ((l.dia + 6) % 7)::smallint = any (h.days))
           end
      from public.push_hours h
      cross join lateral (select p_cuando at time zone privado.zona_de(p_persona) as local) z
      cross join lateral (select z.local::time as hora, extract(dow from z.local)::smallint as dia) l
     where h.user_id = p_persona), true)
$$;
revoke all on function privado.en_su_horario(uuid, timestamptz) from public;

-- Igual que antes, más el horario. Lo que cae fuera no se manda después: queda en la app.
create or replace function public.recoger_notificaciones()
returns table (
  endpoint text, p256dh text, auth text,
  clase text, quien text, persona_id uuid, ficha_id uuid, titulo text, texto text
)
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  return query
    with tomadas as (
      delete from public.push_queue q where q.actor_id = (select auth.uid()) returning q.*
    )
    select d.endpoint, d.p256dh, d.auth,
           case when c.id is not null then 'mensaje'
                when n.kind = 'new' then 'nuevo'
                when n.kind = 'nudge' then 'urge'
                when n.kind = 'done' then 'visto'
                else 'regreso' end,
           u.name, q.actor_id, coalesce(c.task_id, n.task_id), t.title, coalesce(c.body, n.body)
      from tomadas q
      join public.push_devices d on d.user_id = q.user_id
      join public.users u on u.id = q.actor_id
      left join public.comments c on c.id = q.comment_id
      left join public.notifications n on n.id = q.notification_id
      left join public.tasks t on t.id = coalesce(c.task_id, n.task_id)
     where q.created_at > now() - interval '10 minutes'
       and privado.en_su_horario(q.user_id, q.created_at)
     order by q.created_at, q.id;
end;
$$;

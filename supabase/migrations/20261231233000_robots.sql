-- Robots en los grupos (docs/02, sección 61; decisiones 313, 314 y 317).
--
-- Un robot escribe en los grupos donde lo metió quien lo creó, con una dirección secreta. No es una
-- persona: sus mensajes llevan `robot_id` en lugar de `author_id`. Solo escribe; nunca lee.

-- ── 1. Tablas ──────────────────────────────────────────────────────
-- Quién puede crearlos. Nadie se lo pone solo: la app no puede cambiar esta columna.
alter table public.users add column makes_robots boolean not null default false;
update public.users set makes_robots = true where split_part(email, '@', 1) in ('eyder', 'larry', 'mixel');

-- `secret` va en su dirección: solo lo ve quien lo creó. Eliminado, sus mensajes se quedan con su nombre.
create table public.robots (
  id         uuid primary key,
  owner_id   uuid not null references public.users(id) on delete cascade on update cascade,
  name       text not null check (name = btrim(name) and length(name) between 1 and 30),
  look       text not null check (look ~ '^[0-9]{1,2}(-[0-9]{1,2}){4}$'),
  secret     text not null unique check (secret ~ '^[0-9a-f]{64}$'),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index robots_de_alguien on public.robots (owner_id);
create table public.group_robots (
  group_id uuid not null references public.groups(id) on delete cascade,
  robot_id uuid not null references public.robots(id) on delete cascade,
  primary key (group_id, robot_id)
);
create index group_robots_de_un_robot on public.group_robots (robot_id);

alter table public.comments
  alter column author_id drop not null,
  add column robot_id uuid references public.robots(id) on delete cascade,
  add constraint comments_persona_o_robot check (num_nonnulls(author_id, robot_id) = 1),
  add constraint comments_robot_en_grupo check (robot_id is null or group_id is not null);
create index comments_de_robot on public.comments (robot_id) where robot_id is not null;

-- Sin políticas: nadie las lee ni las escribe directo, solo con las funciones de abajo.
alter table public.robots enable row level security;
alter table public.group_robots enable row level security;
revoke all on public.robots, public.group_robots from anon, authenticated;

-- ── 2. Crearlos y cambiarlos ───────────────────────────────────────
create function public.hago_robots()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select u.makes_robots from public.users u where u.id = (select auth.uid())), false)
$$;
create function privado.exigir_robot(p_robot uuid)
returns public.robots language plpgsql stable security definer set search_path = ''
as $$
declare
  v_robot public.robots;
begin
  select r.* into v_robot from public.robots r where r.id = p_robot and r.owner_id = (select auth.uid());
  if not found then
    raise exception 'No existe ese robot' using errcode = 'P0002';
  end if;
  return v_robot;
end;
$$;

create function public.crear_robot(p_id uuid, p_nombre text, p_pinta text, p_secreto text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.hago_robots() then
    raise exception 'No puedes crear robots' using errcode = '42501';
  end if;
  insert into public.robots (id, owner_id, name, look, secret) values (p_id, (select auth.uid()), btrim(p_nombre), p_pinta, p_secreto);
end;
$$;
create function public.cambiar_robot(p_id uuid, p_nombre text, p_pinta text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.exigir_robot(p_id);
  update public.robots set name = btrim(p_nombre), look = p_pinta where id = p_id;
end;
$$;
-- `p_si` en falso lo regresa, con los grupos que tenía.
create function public.eliminar_robot(p_id uuid, p_si boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.exigir_robot(p_id);
  update public.robots set deleted_at = case when p_si then now() end where id = p_id;
end;
$$;

create function public.meter_robot(p_robot uuid, p_grupo uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_robot public.robots := privado.exigir_robot(p_robot);
begin
  perform privado.exigir_grupo(p_grupo);
  insert into public.group_robots (group_id, robot_id) values (p_grupo, p_robot) on conflict do nothing;
  if found then
    insert into public.group_events (group_id, author_id, what)
    values (p_grupo, (select auth.uid()), jsonb_build_object('que', 'robot', 'nombre', v_robot.name));
  end if;
end;
$$;
create function public.sacar_robot(p_robot uuid, p_grupo uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_robot public.robots := privado.exigir_robot(p_robot);
begin
  delete from public.group_robots where group_id = p_grupo and robot_id = p_robot;
  if found then
    insert into public.group_events (group_id, author_id, what)
    values (p_grupo, (select auth.uid()), jsonb_build_object('que', 'sinrobot', 'nombre', v_robot.name));
  end if;
end;
$$;
-- Un robot no se queda en un grupo sin quien responda por él.
create function privado.sale_con_sus_robots()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.group_robots gr using public.robots r
   where gr.robot_id = r.id and gr.group_id = old.group_id and r.owner_id = old.user_id;
  return old;
end;
$$;
create trigger sale_con_sus_robots after delete on public.group_members
  for each row execute function privado.sale_con_sus_robots();

-- Los míos y los que están, o escribieron, en mis grupos. El secreto, solo de los míos.
create function public.mis_robots()
returns table (id uuid, nombre text, pinta text, de uuid, grupos uuid[], secreto text, borrado boolean)
language sql stable security definer set search_path = ''
as $$
  with mios as (select m.* from public.group_members m where m.user_id = (select auth.uid()))
  select r.id, r.name, r.look, r.owner_id,
         array(select gr.group_id from public.group_robots gr join mios m on m.group_id = gr.group_id where gr.robot_id = r.id),
         case when r.owner_id = (select auth.uid()) and r.deleted_at is null then r.secret end,
         r.deleted_at is not null
    from public.robots r
   where (r.owner_id = (select auth.uid()) and r.deleted_at is null)
      or exists (select 1 from public.group_robots gr join mios m on m.group_id = gr.group_id where gr.robot_id = r.id and r.deleted_at is null)
      or exists (select 1 from public.comments c join mios m on m.group_id = c.group_id
                  where c.robot_id = r.id and c.created_at >= m.joined_at - interval '30 days')
   order by r.created_at, r.id
$$;

-- ── 3. Escribir ────────────────────────────────────────────────────
-- La llama el servidor sin sesión: la única llave es el secreto. Cada parte es un mensaje. Regresa a
-- quién avisarle; nunca lo que se dice en el grupo.
create function public.robot_escribe(p_secreto text, p_partes text[])
returns table (
  endpoint text, p256dh text, auth text,
  clase text, quien text, persona_id uuid, ficha_id uuid, titulo text, texto text,
  grupo_id uuid, grupo text, etiqueta boolean
)
language plpgsql security definer set search_path = ''
as $$
declare
  v_robot   public.robots;
  v_grupo   uuid;
  v_mensaje public.comments;
  v_primero public.comments;
  i         integer;
begin
  select r.* into v_robot from public.robots r where r.secret = p_secreto and r.deleted_at is null;
  if not found then
    raise exception 'No existe ese robot' using errcode = 'P0002';
  end if;
  if coalesce(cardinality(p_partes), 0) not between 1 and 25
     or exists (select 1 from unnest(p_partes) x where x is null or btrim(x) = '' or length(x) > 2000) then
    raise exception 'Ese mensaje no se puede guardar' using errcode = '22023';
  end if;
  if not exists (select 1 from public.group_robots gr where gr.robot_id = v_robot.id) then
    raise exception 'Ese robot no está en ningún grupo' using errcode = '55000';
  end if;
  for v_grupo in select gr.group_id from public.group_robots gr where gr.robot_id = v_robot.id loop
    for i in 1 .. cardinality(p_partes) loop
      insert into public.comments (group_id, robot_id, kind, body, created_at)
      values (v_grupo, v_robot.id, 'message', p_partes[i], now() + make_interval(secs => i / 1000.0))
      returning * into v_mensaje;
      if i = 1 then
        v_primero := v_mensaje;
      end if;
    end loop;
    return query
      select d.endpoint, d.p256dh, d.auth, 'mensaje'::text, replace(v_robot.name, ' ', chr(160)), v_robot.id, null::uuid, null::text, v_primero.body,
             g.id, g.name, false
        from public.group_members m
        join public.groups g on g.id = m.group_id
        join public.push_devices d on d.user_id = m.user_id
       where m.group_id = v_grupo and privado.en_su_horario(m.user_id, now()) and privado.suena(m.user_id, v_primero);
  end loop;
end;
$$;

-- Lo mismo de antes, y ahora también lo de un robot.
create or replace function public.mis_grupos_chat()
returns table (
  id uuid, grupo_id uuid, autor_id uuid, texto text, creado timestamptz, responde_a uuid,
  segundos smallint, destacado boolean, sin_leer boolean, hecho jsonb)
language sql stable security definer set search_path = ''
as $$
  with mios as (select m.* from public.group_members m where m.user_id = (select auth.uid())),
  todo as (
    select c.id, c.group_id, coalesce(c.author_id, c.robot_id) as author_id, c.body, c.created_at, c.reply_to, v.seconds, s.comment_id is not null as destacado,
           c.author_id is distinct from m.user_id and c.created_at > m.last_read_at as sin_leer, null::jsonb as hecho
      from mios m
      join public.comments c on c.group_id = m.group_id and c.created_at >= m.joined_at - interval '30 days'
      left join public.voice_notes v on v.comment_id = c.id
      left join public.message_stars s on s.comment_id = c.id and s.user_id = m.user_id
    union all
    select e.id, e.group_id, e.author_id, '', e.created_at, null, null, false, false, e.what
      from mios m join public.group_events e on e.group_id = m.group_id and e.created_at >= m.joined_at - interval '30 days'
  ),
  contado as (select t.*, row_number() over (order by t.created_at desc, t.id) as n from todo t)
  select c.id, c.group_id, c.author_id, c.body, c.created_at, c.reply_to, c.seconds, c.destacado, c.sin_leer, c.hecho
    from contado c where c.n <= 900 or c.destacado
   order by c.created_at desc, c.id
$$;

-- ── 4. Permisos ────────────────────────────────────────────────────
revoke all on function privado.exigir_robot(uuid), privado.sale_con_sus_robots(),
  public.hago_robots(), public.crear_robot(uuid, text, text, text), public.cambiar_robot(uuid, text, text), public.eliminar_robot(uuid, boolean),
  public.meter_robot(uuid, uuid), public.sacar_robot(uuid, uuid), public.mis_robots(), public.robot_escribe(text, text[]) from public, anon;
grant execute on function public.hago_robots(), public.crear_robot(uuid, text, text, text), public.cambiar_robot(uuid, text, text),
  public.eliminar_robot(uuid, boolean), public.meter_robot(uuid, uuid), public.sacar_robot(uuid, uuid), public.mis_robots() to authenticated, service_role;
grant execute on function public.robot_escribe(text, text[]) to anon, authenticated, service_role;

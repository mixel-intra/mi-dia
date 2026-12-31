-- Grupos, chats fijos, no molestar, quién está ocupado y el avatar (docs/02, sección 57; decisión 307).
--
-- Un grupo es un chat más: sus mensajes viven en `comments` con `group_id`, y con eso traen fotos,
-- archivos, ligas, notas de voz, reacciones y destacados. Lo que pasa en el grupo y no es un mensaje
-- va en `group_events`. Nadie administra: cualquiera del grupo agrega o le cambia el nombre y la foto,
-- y cada quien se sale. Todo se escribe con funciones; las tablas solo se leen.

-- ── 1. Tablas ──────────────────────────────────────────────────────
create table public.groups (
  id           uuid primary key,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name         text not null check (name = btrim(name) and length(name) between 1 and 40),
  photo        text check (photo is null or (photo like 'data:image/jpeg;base64,%' and length(photo) <= 120000)),
  created_at   timestamptz not null default now()
);
-- `last_read_at`: hasta dónde leyó. Quien entra ve los 30 días anteriores a `joined_at`, ya leídos.
create table public.group_members (
  group_id     uuid not null references public.groups(id) on delete cascade,
  user_id      uuid not null references public.users(id) on delete cascade on update cascade,
  joined_at    timestamptz not null default now(),
  last_read_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_de_alguien on public.group_members (user_id);
create table public.group_events (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups(id) on delete cascade,
  author_id  uuid not null references public.users(id) on delete cascade on update cascade,
  what       jsonb not null,
  created_at timestamptz not null default now()
);
create index group_events_de_un_grupo on public.group_events (group_id, created_at desc);

-- Lo que solo veo yo: qué va arriba, qué no suena (personas y grupos) y hasta cuándo no me molestan.
create table public.chat_prefs (
  user_id    uuid primary key default auth.uid() references public.users(id) on delete cascade on update cascade,
  pinned     uuid[] not null default '{}' check (cardinality(pinned) <= 500),
  muted      uuid[] not null default '{}' check (cardinality(muted) <= 500),
  calm_until timestamptz
);
-- Los ratos de hoy en que alguien está ocupado: solo de qué hora a qué hora, nunca de qué es.
create table public.busy_times (
  user_id uuid not null references public.users(id) on delete cascade on update cascade,
  kind    text not null check (kind in ('junta', 'solo')),
  from_at timestamptz not null,
  to_at   timestamptz not null check (to_at > from_at)
);
create index busy_times_de_alguien on public.busy_times (user_id);

-- El avatar de pixeles (monito.ts): seis números. Vacío, el de siempre.
alter table public.users add column avatar text not null default '' check (avatar ~ '^([0-9]{1,2}(-[0-9]{1,2}){5})?$');
grant update (avatar) on public.users to authenticated;

-- ── 2. Mensajes ────────────────────────────────────────────────────
-- `mentions`: a quién etiqueta. Solo sirve para avisarle aunque tenga el grupo en silencio.
alter table public.comments
  add column group_id uuid references public.groups(id) on delete cascade,
  add column mentions uuid[] not null default '{}',
  drop constraint comments_ficha_o_persona,
  add constraint comments_ficha_persona_o_grupo check (num_nonnulls(task_id, to_user, group_id) = 1);
create index comments_de_grupo on public.comments (group_id, created_at desc) where group_id is not null;

-- ── 3. Quién ve qué ────────────────────────────────────────────────
create function privado.en_grupo(p_grupo uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.group_members m where m.group_id = p_grupo and m.user_id = (select auth.uid()))
$$;
create function privado.veo_en_grupo(p_grupo uuid, p_cuando timestamptz)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.group_members m
     where m.group_id = p_grupo and m.user_id = (select auth.uid()) and p_cuando >= m.joined_at - interval '30 days')
$$;
revoke all on function privado.en_grupo(uuid), privado.veo_en_grupo(uuid, timestamptz) from public;
grant execute on function privado.en_grupo(uuid), privado.veo_en_grupo(uuid, timestamptz) to authenticated, service_role;

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_events enable row level security;
alter table public.chat_prefs enable row level security;
alter table public.busy_times enable row level security;
revoke all on public.groups, public.group_members, public.group_events, public.chat_prefs, public.busy_times from anon, authenticated;
grant select on public.groups, public.group_members, public.group_events to authenticated;
grant select, insert, update on public.chat_prefs to authenticated;
create policy "ver mis grupos" on public.groups for select to authenticated using (privado.en_grupo(id));
create policy "ver a la gente de mis grupos" on public.group_members for select to authenticated using (privado.en_grupo(group_id));
create policy "ver lo que pasó en mis grupos" on public.group_events for select to authenticated using (privado.veo_en_grupo(group_id, created_at));
create policy "mis chats fijos y callados" on public.chat_prefs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- busy_times no lleva política: nadie la lee directo, solo por ocupados().
create policy "ver los mensajes de mis grupos" on public.comments for select to authenticated
  using (group_id is not null and privado.veo_en_grupo(group_id, created_at));

-- Lo mismo de antes, y ahora también lo de mis grupos. De aquí salen archivos, ligas y reacciones.
create or replace function privado.veo_mensaje(p_comentario uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.comments c
     where c.id = p_comentario
       and (privado.en_conversacion(c.task_id)
            or (c.to_user is not null and (select auth.uid()) in (c.author_id, c.to_user))
            or (c.group_id is not null and privado.veo_en_grupo(c.group_id, c.created_at))))
$$;
create or replace function public.nota_de_voz(p_comentario uuid)
returns table (mime text, audio text)
language sql stable security definer set search_path = ''
as $$
  select v.mime, encode(v.audio, 'base64')
    from public.voice_notes v
   where v.comment_id = p_comentario and (select auth.uid()) is not null and privado.veo_mensaje(v.comment_id)
$$;

-- Lo mismo de antes; en un grupo del que me salí ya no cambio nada.
create or replace function privado.mensaje_por_cambiar(p_mensaje uuid)
returns public.comments
language plpgsql security definer set search_path = ''
as $$
declare
  v_mensaje public.comments;
begin
  if (select auth.uid()) is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  select c.* into v_mensaje from public.comments c
   where c.id = p_mensaje and c.author_id = (select auth.uid()) and c.kind = 'message'
     and (c.group_id is null or privado.en_grupo(c.group_id))
   for update;
  if not found then
    raise exception 'No existe ese mensaje' using errcode = 'P0002';
  end if;
  if v_mensaje.to_user is distinct from v_mensaje.author_id and v_mensaje.created_at < now() - interval '16 minutes' then
    raise exception 'Ya pasaron 15 minutos' using errcode = '22023';
  end if;
  return v_mensaje;
end;
$$;

-- ── 4. El grupo ────────────────────────────────────────────────────
create function privado.exigir_grupo(p_grupo uuid)
returns void language plpgsql stable security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if not privado.en_grupo(p_grupo) then
    raise exception 'No existe ese grupo' using errcode = 'P0002';
  end if;
end;
$$;

-- De esas personas, las que entraron. Alguien de otro equipo no entra: es un error.
create function privado.meter_al_grupo(p_grupo uuid, p_personas uuid[])
returns uuid[] language plpgsql security definer set search_path = ''
as $$
declare
  v_nuevas uuid[];
begin
  if exists (select 1 from unnest(p_personas) x
              where not exists (select 1 from public.users u where u.id = x and u.workspace_id = (select privado.mi_workspace()))) then
    raise exception 'Esa persona no es de tu equipo' using errcode = '42501';
  end if;
  with entraron as (
    insert into public.group_members (group_id, user_id) select p_grupo, x from unnest(p_personas) x
    on conflict do nothing returning user_id)
  select array_agg(user_id) into v_nuevas from entraron;
  return v_nuevas;
end;
$$;

create function public.crear_grupo(p_id uuid, p_nombre text, p_personas uuid[])
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if (select count(distinct x) from unnest(p_personas) x where x <> v_yo) < 2 then
    raise exception 'Un grupo es de tres o más' using errcode = '22023';
  end if;
  insert into public.groups (id, workspace_id, name) values (p_id, (select privado.mi_workspace()), btrim(p_nombre));
  perform privado.meter_al_grupo(p_id, p_personas || v_yo);
  insert into public.group_events (group_id, author_id, what) values (p_id, v_yo, '{"que":"creo"}');
end;
$$;

create function public.nombrar_grupo(p_grupo uuid, p_nombre text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.exigir_grupo(p_grupo);
  update public.groups set name = btrim(p_nombre) where id = p_grupo and name <> btrim(p_nombre);
  if found then
    insert into public.group_events (group_id, author_id, what)
    values (p_grupo, (select auth.uid()), jsonb_build_object('que', 'nombre', 'nombre', btrim(p_nombre)));
  end if;
end;
$$;

create function public.poner_foto_de_grupo(p_grupo uuid, p_foto text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.exigir_grupo(p_grupo);
  update public.groups set photo = p_foto where id = p_grupo and photo is distinct from p_foto;
  if found then
    insert into public.group_events (group_id, author_id, what) values (p_grupo, (select auth.uid()), '{"que":"foto"}');
  end if;
end;
$$;

create function public.agregar_al_grupo(p_grupo uuid, p_personas uuid[])
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_nuevas uuid[];
begin
  perform privado.exigir_grupo(p_grupo);
  v_nuevas := privado.meter_al_grupo(p_grupo, p_personas);
  if v_nuevas is not null then
    insert into public.group_events (group_id, author_id, what)
    values (p_grupo, (select auth.uid()), jsonb_build_object('que', 'agrego', 'a', to_jsonb(v_nuevas)));
  end if;
end;
$$;

-- Si era la última persona, ya nadie lo puede ver: el grupo se va con lo suyo.
create function public.salir_del_grupo(p_grupo uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.exigir_grupo(p_grupo);
  -- En fila: si dos salen a la vez, el último sí lo ve vacío.
  perform 1 from public.groups where id = p_grupo for update;
  delete from public.group_members where group_id = p_grupo and user_id = (select auth.uid());
  update public.chat_prefs set pinned = array_remove(pinned, p_grupo), muted = array_remove(muted, p_grupo)
   where user_id = (select auth.uid());
  if exists (select 1 from public.group_members where group_id = p_grupo) then
    insert into public.group_events (group_id, author_id, what) values (p_grupo, (select auth.uid()), '{"que":"salio"}');
  else
    delete from public.groups where id = p_grupo;
  end if;
end;
$$;

-- ── 5. Escribir y leer ─────────────────────────────────────────────
create function privado.guardar_liga(p_mensaje public.comments, p_liga jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  -- La liga tiene que estar en lo que se escribió: la vista previa no puede hablar de otra.
  -- Sin «https://»: se puede escribir «we.tl/algo».
  if coalesce(p_liga ->> 'url', '') !~ '^https?://.' or position(regexp_replace(p_liga ->> 'url', '^https?://', '') in p_mensaje.body) = 0 then
    raise exception 'Esa liga no está en el mensaje' using errcode = '22023';
  end if;
  insert into public.link_previews (comment_id, url, title, description, thumb)
  values (p_mensaje.id, p_liga ->> 'url', left(btrim(p_liga ->> 'titulo'), 200), left(btrim(coalesce(p_liga ->> 'descripcion', '')), 300),
          privado.ruta_mia(p_liga ->> 'miniatura'));
end;
$$;
create or replace function public.escribirle_con_adjunto(
  p_otro uuid, p_texto text, p_tarea uuid default null, p_responde uuid default null,
  p_archivo jsonb default null, p_liga jsonb default null)
returns public.comments
language plpgsql security definer set search_path = ''
as $$
declare
  v_mensaje public.comments;
begin
  v_mensaje := public.escribirle(p_otro, p_texto, p_tarea, p_responde);
  if p_archivo is not null then
    perform privado.guardar_archivo(v_mensaje.id, null, p_archivo);
  end if;
  if p_liga is not null then
    perform privado.guardar_liga(v_mensaje, p_liga);
  end if;
  return v_mensaje;
end;
$$;

create function public.escribir_en_grupo(
  p_grupo      uuid,
  p_texto      text default null,
  p_responde   uuid default null,
  p_etiqueta   uuid[] default '{}',
  p_audio      text default null,
  p_mime       text default null,
  p_segundos   integer default null,
  p_archivo    jsonb default null,
  p_liga       jsonb default null)
returns public.comments
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo      uuid := (select auth.uid());
  v_texto   text := btrim(coalesce(p_texto, ''));
  v_audio   bytea;
  v_mensaje public.comments;
begin
  perform privado.exigir_grupo(p_grupo);
  if p_responde is not null and not exists (
       select 1 from public.comments c where c.id = p_responde and c.group_id = p_grupo and privado.veo_en_grupo(c.group_id, c.created_at)) then
    raise exception 'No existe ese mensaje' using errcode = 'P0002';
  end if;
  if p_audio is not null then
    begin
      v_audio := decode(p_audio, 'base64');
    exception when others then
      raise exception 'Ese audio no se puede guardar' using errcode = '22023';
    end;
    v_texto := 'Nota de voz';
  elsif v_texto = '' or length(v_texto) > 2000 then
    raise exception 'Escribe algo (hasta 2000 letras)' using errcode = '22023';
  end if;
  insert into public.comments (group_id, author_id, kind, body, reply_to, mentions)
  values (p_grupo, v_yo, 'message', v_texto, p_responde,
          array(select m.user_id from public.group_members m where m.group_id = p_grupo and m.user_id = any (p_etiqueta) and m.user_id <> v_yo))
  returning * into v_mensaje;
  if v_audio is not null then
    -- La tabla revisa el formato, la duración y el peso.
    insert into public.voice_notes (comment_id, seconds, mime, audio) values (v_mensaje.id, p_segundos, p_mime, v_audio);
  end if;
  if p_archivo is not null then
    perform privado.guardar_archivo(v_mensaje.id, null, p_archivo);
  end if;
  if p_liga is not null then
    perform privado.guardar_liga(v_mensaje, p_liga);
  end if;
  return v_mensaje;
end;
$$;

create function public.leer_grupo(p_grupo uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.exigir_grupo(p_grupo);
  update public.group_members set last_read_at = now() where group_id = p_grupo and user_id = (select auth.uid());
end;
$$;

-- Los chats de mis grupos: mensajes y lo que pasó. Lo más nuevo, y todo lo destacado.
create function public.mis_grupos_chat()
returns table (
  id uuid, grupo_id uuid, autor_id uuid, texto text, creado timestamptz, responde_a uuid,
  segundos smallint, destacado boolean, sin_leer boolean, hecho jsonb)
language sql stable security definer set search_path = ''
as $$
  with mios as (select m.* from public.group_members m where m.user_id = (select auth.uid())),
  todo as (
    select c.id, c.group_id, c.author_id, c.body, c.created_at, c.reply_to, v.seconds, s.comment_id is not null as destacado,
           c.author_id <> m.user_id and c.created_at > m.last_read_at as sin_leer, null::jsonb as hecho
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

-- Lo mismo de antes, y en un grupo: hasta dónde leyeron todos.
create or replace function public.mis_vistos()
returns table (otro_id uuid, tarea_id uuid, hasta timestamptz)
language sql stable security definer set search_path = ''
as $$
  with yo as (select (select auth.uid()) as id)
  select r.user_id, null::uuid, r.last_read_at
    from yo join public.chat_reads r on r.other_id = yo.id
  union all
  select r.user_id, t.id, r.last_read_at
    from yo
    join public.tasks t on t.sent_by is not null and t.sent_by <> t.owner_id and yo.id in (t.owner_id, t.sent_by)
    join public.comment_reads r
      on r.task_id = t.id and r.user_id = case when t.owner_id = yo.id then t.sent_by else t.owner_id end
   where exists (select 1 from public.comments c where c.task_id = t.id and c.author_id = yo.id and c.kind = 'message')
  union all
  select o.group_id, null, min(o.last_read_at)
    from yo
    join public.group_members m on m.user_id = yo.id
    join public.group_members o on o.group_id = m.group_id and o.user_id <> yo.id
   group by o.group_id
$$;

-- ── 6. Ocupado ─────────────────────────────────────────────────────
-- Mis ratos de un día, en minutos de mi zona: sustituyen a los que había.
create function public.poner_ocupado(p_dia date, p_ratos jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_yo   uuid := (select auth.uid());
  v_zona text := privado.zona_de((select auth.uid()));
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if jsonb_typeof(p_ratos) <> 'array' or jsonb_array_length(p_ratos) > 200 or p_dia not between public.hoy() - 1 and public.hoy() + 1 then
    raise exception 'Esos ratos no se pueden guardar' using errcode = '22023';
  end if;
  -- En fila: dos ventanas a la vez no los duplican.
  perform 1 from public.users where id = v_yo for update;
  delete from public.busy_times where user_id = v_yo;
  insert into public.busy_times (user_id, kind, from_at, to_at)
  select v_yo, r.que, (p_dia + make_interval(mins => r.de)) at time zone v_zona, (p_dia + make_interval(mins => r.a)) at time zone v_zona
    from jsonb_to_recordset(p_ratos) as r (que text, de integer, a integer)
   where r.de between 0 and 1440 and r.a between 0 and 1440;
end;
$$;

-- Quién de mi equipo está ocupado ahora y hasta cuándo. La junta dice más que el no molestar, y ese
-- más que un rato apartado.
create function public.ocupados()
returns table (persona_id uuid, que text, hasta timestamptz)
language sql stable security definer set search_path = ''
as $$
  select distinct on (x.user_id) x.user_id, x.que, x.hasta
    from (
      select b.user_id, b.kind as que, max(b.to_at) as hasta, case b.kind when 'junta' then 1 else 3 end as orden
        from public.busy_times b where b.from_at <= now() and b.to_at > now() group by b.user_id, b.kind
      union all
      select p.user_id, 'calma', p.calm_until, 2 from public.chat_prefs p where p.calm_until > now()
    ) x
    join public.users u on u.id = x.user_id
   where u.workspace_id = (select privado.mi_workspace()) and u.id <> (select auth.uid())
   order by x.user_id, x.orden
$$;

-- ── 7. Notificaciones ──────────────────────────────────────────────
-- Un mensaje de grupo le avisa a todos los demás.
create or replace function privado.notificar_mensaje()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.kind <> 'message' then
    return new;
  end if;
  insert into public.push_queue (user_id, actor_id, comment_id)
  select p.id, new.author_id, new.id
    from (
      select new.to_user as id
      union all
      select case new.author_id when t.sent_by then t.owner_id when t.owner_id then t.sent_by end from public.tasks t where t.id = new.task_id
      union all
      select m.user_id from public.group_members m where m.group_id = new.group_id
    ) p
   where p.id <> new.author_id and exists (select 1 from public.push_devices d where d.user_id = p.id);
  return new;
end;
$$;

-- No molestar calla todo. Lo silenciado calla sus mensajes, salvo que en un grupo me etiqueten.
create function privado.suena(p_persona uuid, p_mensaje public.comments)
returns boolean language sql stable security definer set search_path = ''
as $$
  select not exists (
    select 1 from public.chat_prefs p
     where p.user_id = p_persona
       and (p.calm_until > now()
            or (p_mensaje.id is not null and coalesce(p_mensaje.group_id, p_mensaje.author_id) = any (p.muted)
                and not (p_persona = any (p_mensaje.mentions)))))
$$;
revoke all on function privado.suena(uuid, public.comments), privado.exigir_grupo(uuid), privado.meter_al_grupo(uuid, uuid[]),
  privado.guardar_liga(public.comments, jsonb) from public;

drop function public.recoger_notificaciones();
create function public.recoger_notificaciones()
returns table (
  endpoint text, p256dh text, auth text,
  clase text, quien text, persona_id uuid, ficha_id uuid, titulo text, texto text,
  grupo_id uuid, grupo text, etiqueta boolean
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
           u.name, q.actor_id, coalesce(c.task_id, n.task_id), t.title, coalesce(c.body, n.body),
           g.id, g.name, coalesce(q.user_id = any (c.mentions), false)
      from tomadas q
      join public.push_devices d on d.user_id = q.user_id
      join public.users u on u.id = q.actor_id
      left join public.comments c on c.id = q.comment_id
      left join public.groups g on g.id = c.group_id
      left join public.notifications n on n.id = q.notification_id
      left join public.tasks t on t.id = coalesce(c.task_id, n.task_id)
     where q.created_at > now() - interval '10 minutes'
       and privado.en_su_horario(q.user_id, q.created_at)
       and privado.suena(q.user_id, c)
     order by q.created_at, q.id;
end;
$$;

-- ── 8. Permisos y tiempo real ──────────────────────────────────────
revoke all on function public.crear_grupo(uuid, text, uuid[]), public.nombrar_grupo(uuid, text), public.poner_foto_de_grupo(uuid, text),
  public.agregar_al_grupo(uuid, uuid[]), public.salir_del_grupo(uuid), public.leer_grupo(uuid), public.mis_grupos_chat(),
  public.escribir_en_grupo(uuid, text, uuid, uuid[], text, text, integer, jsonb, jsonb),
  public.poner_ocupado(date, jsonb), public.ocupados(), public.recoger_notificaciones() from public, anon;
grant execute on function public.crear_grupo(uuid, text, uuid[]), public.nombrar_grupo(uuid, text), public.poner_foto_de_grupo(uuid, text),
  public.agregar_al_grupo(uuid, uuid[]), public.salir_del_grupo(uuid), public.leer_grupo(uuid), public.mis_grupos_chat(),
  public.escribir_en_grupo(uuid, text, uuid, uuid[], text, text, integer, jsonb, jsonb),
  public.poner_ocupado(date, jsonb), public.ocupados(), public.recoger_notificaciones() to authenticated, service_role;

alter publication supabase_realtime add table public.group_events;

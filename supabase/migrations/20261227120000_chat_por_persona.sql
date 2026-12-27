-- Un chat por persona (docs/02, sección 35; decisión 210).
--
-- Los mensajes siguen en `comments`. Uno puede ser de una ficha (como siempre) o ir directo a
-- una persona (`to_user`, sin ficha). Nada de lo escrito se mueve ni se borra, y la versión
-- anterior de la app sigue leyendo lo suyo: solo pide mensajes por ficha.

-- ── 1. Columnas y tablas ───────────────────────────────────────────
alter table public.comments
  alter column task_id drop not null,
  add column to_user  uuid references public.users(id) on delete cascade on update cascade,
  add column reply_to uuid references public.comments(id) on delete set null,
  add column returned boolean not null default false,   -- es el porqué de «Le falta»
  add constraint comments_ficha_o_persona check ((task_id is null) <> (to_user is null)),
  add constraint comments_no_a_mi check (to_user is null or to_user <> author_id);
create index comments_directos on public.comments (author_id, to_user, created_at) where to_user is not null;

create policy "ver mis mensajes directos" on public.comments
  for select to authenticated
  using (to_user is not null and (select auth.uid()) in (author_id, to_user));

-- Hasta dónde leí el chat con cada persona.
create table public.chat_reads (
  user_id      uuid not null references public.users(id) on delete cascade on update cascade,
  other_id     uuid not null references public.users(id) on delete cascade on update cascade,
  last_read_at timestamptz not null default now(),
  primary key (user_id, other_id)
);
alter table public.chat_reads enable row level security;
revoke all on public.chat_reads from anon, authenticated;
grant select on public.chat_reads to authenticated;
create policy "ver hasta dónde leí" on public.chat_reads
  for select to authenticated using (user_id = (select auth.uid()));

-- Mis destacados: son de cada quien, la otra persona no los ve.
create table public.message_stars (
  user_id    uuid not null references public.users(id) on delete cascade on update cascade,
  comment_id uuid not null references public.comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, comment_id)
);
alter table public.message_stars enable row level security;
revoke all on public.message_stars from anon, authenticated;
grant select, delete on public.message_stars to authenticated;
grant insert (user_id, comment_id) on public.message_stars to authenticated;
create policy "ver mis destacados" on public.message_stars
  for select to authenticated using (user_id = (select auth.uid()));
-- Solo lo que puedo leer: la RLS de comments decide.
create policy "destacar un mensaje" on public.message_stars
  for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.comments c where c.id = comment_id));
create policy "quitar un destacado" on public.message_stars
  for delete to authenticated using (user_id = (select auth.uid()));

-- ── 2. Escribirle a alguien ────────────────────────────────────────
-- Texto o nota de voz, sobre una ficha o no, y en respuesta a otro mensaje o no. Al responder un
-- mensaje de una ficha, la respuesta es de esa ficha.
create function public.escribirle(
  p_otro     uuid,
  p_texto    text default null,
  p_tarea    uuid default null,
  p_responde uuid default null,
  p_audio    text default null,
  p_mime     text default null,
  p_segundos integer default null)
returns public.comments
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo      uuid := (select auth.uid());
  v_texto   text := btrim(coalesce(p_texto, ''));
  v_tarea   uuid := p_tarea;
  v_audio   bytea;
  v_mensaje public.comments;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if p_otro is null or p_otro = v_yo or not exists (
       select 1 from public.users a join public.users b on b.workspace_id = a.workspace_id
        where a.id = v_yo and b.id = p_otro) then
    raise exception 'Esa persona no es de tu equipo' using errcode = '42501';
  end if;

  if p_responde is not null then
    select c.* into v_mensaje
      from public.comments c
      left join public.tasks t on t.id = c.task_id
     where c.id = p_responde and c.kind = 'message'
       and ((c.author_id = v_yo and c.to_user = p_otro) or (c.author_id = p_otro and c.to_user = v_yo)
            or (t.owner_id = v_yo and t.sent_by = p_otro) or (t.owner_id = p_otro and t.sent_by = v_yo));
    if not found then
      raise exception 'No existe ese mensaje' using errcode = 'P0002';
    end if;
    v_tarea := coalesce(v_tarea, v_mensaje.task_id);
  end if;

  if v_tarea is not null and not exists (
       select 1 from public.tasks t
        where t.id = v_tarea
          and ((t.owner_id = v_yo and t.sent_by = p_otro) or (t.owner_id = p_otro and t.sent_by = v_yo))) then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;

  if p_audio is not null then
    if p_mime is null or p_mime not in ('audio/webm', 'audio/mp4', 'audio/ogg') then
      raise exception 'Ese audio no se puede guardar' using errcode = '22023';
    end if;
    if p_segundos is null or p_segundos < 1 or p_segundos > 120 then
      raise exception 'La nota dura hasta 2 minutos' using errcode = '22023';
    end if;
    begin
      v_audio := decode(p_audio, 'base64');
    exception when others then
      raise exception 'Ese audio no se puede guardar' using errcode = '22023';
    end;
    if octet_length(v_audio) < 1 or octet_length(v_audio) > 3000000 then
      raise exception 'La nota pesa demasiado' using errcode = '22023';
    end if;
    v_texto := 'Nota de voz';
  elsif v_texto = '' or length(v_texto) > 2000 then
    raise exception 'Escribe algo (hasta 2000 letras)' using errcode = '22023';
  end if;

  insert into public.comments (task_id, to_user, author_id, kind, body, reply_to)
  values (v_tarea, case when v_tarea is null then p_otro end, v_yo, 'message', v_texto, p_responde)
  returning * into v_mensaje;
  if v_audio is not null then
    insert into public.voice_notes (comment_id, seconds, mime, audio) values (v_mensaje.id, p_segundos, p_mime, v_audio);
  end if;
  return v_mensaje;
end;
$$;

-- Oír una nota: también las que van directo a una persona.
create or replace function public.nota_de_voz(p_comentario uuid)
returns table (mime text, audio text)
language sql stable security definer set search_path = ''
as $$
  select v.mime, encode(v.audio, 'base64')
    from public.voice_notes v
    join public.comments c on c.id = v.comment_id
   where v.comment_id = p_comentario
     and (select auth.uid()) is not null
     and (privado.en_conversacion(c.task_id) or (c.to_user is not null and (select auth.uid()) in (c.author_id, c.to_user)))
$$;

-- ── 3. Leer ────────────────────────────────────────────────────────
-- Con ficha, solo lo de esa ficha; sin ficha, todo el chat con esa persona.
create function public.leer_chat(p_otro uuid, p_tarea uuid default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if p_tarea is null then
    if not exists (select 1 from public.users a join public.users b on b.workspace_id = a.workspace_id
                    where a.id = v_yo and b.id = p_otro and a.id <> b.id) then
      raise exception 'Esa persona no es de tu equipo' using errcode = '42501';
    end if;
    insert into public.chat_reads (user_id, other_id, last_read_at) values (v_yo, p_otro, now())
    on conflict (user_id, other_id) do update set last_read_at = now();
  end if;
  insert into public.comment_reads (task_id, user_id, last_read_at)
  select t.id, v_yo, now() from public.tasks t
   where ((t.owner_id = v_yo and t.sent_by = p_otro) or (t.owner_id = p_otro and t.sent_by = v_yo))
     and (p_tarea is null or t.id = p_tarea)
     and exists (select 1 from public.comments c where c.task_id = t.id)
  on conflict (task_id, user_id) do update set last_read_at = now();
  update public.notifications n set read_at = now()
    from public.tasks t
   where t.id = n.task_id and n.user_id = v_yo and n.kind in ('comment', 'reply') and n.read_at is null
     and ((t.owner_id = v_yo and t.sent_by = p_otro) or (t.owner_id = p_otro and t.sent_by = v_yo))
     and (p_tarea is null or t.id = p_tarea);
end;
$$;

-- ── 4. Todo mi chat ────────────────────────────────────────────────
-- Mensajes y lo que pasó con las fichas entre los dos, de lo más nuevo a lo más viejo. Los
-- destacados no se pierden aunque sean viejos.
create function public.mi_chat()
returns table (
  id         text,
  tipo       text,          -- mensaje, urge, pide, fin, ok
  otro_id    uuid,
  autor_id   uuid,
  tarea_id   uuid,
  titulo     text,
  texto      text,
  creado     timestamptz,
  responde_a uuid,
  segundos   smallint,
  destacado  boolean,
  sin_leer   boolean,
  regreso    boolean
)
language sql stable security definer set search_path = ''
as $$
  with yo as (select (select auth.uid()) as id),
  fichas as (
    select t.*, case when t.sent_by = yo.id then t.owner_id else t.sent_by end as otro
      from yo join public.tasks t
        on t.sent_by is not null and t.sent_by <> t.owner_id and (t.owner_id = yo.id or t.sent_by = yo.id)
  ),
  mensajes as (
    select c.id, c.kind, f.otro, c.author_id, c.task_id, f.title, c.body, c.created_at, c.reply_to, c.returned
      from fichas f join public.comments c on c.task_id = f.id
    union all
    select c.id, c.kind, case when c.author_id = yo.id then c.to_user else c.author_id end, c.author_id, null, null,
           c.body, c.created_at, c.reply_to, c.returned
      from yo join public.comments c on c.to_user is not null and (c.author_id = yo.id or c.to_user = yo.id)
  ),
  todo as (
    select m.id::text as id, case when m.kind = 'nudge' then 'urge' else 'mensaje' end as tipo, m.otro as otro_id,
           m.author_id as autor_id, m.task_id as tarea_id, m.title as titulo, m.body as texto, m.created_at as creado,
           m.reply_to as responde_a, v.seconds::smallint as segundos, (s.comment_id is not null) as destacado,
           (m.kind = 'message' and m.author_id <> yo.id
             and m.created_at > greatest(coalesce(l.last_read_at, '-infinity'), coalesce(r.last_read_at, '-infinity'))) as sin_leer,
           m.returned as regreso
      from yo cross join mensajes m
      left join public.voice_notes v on v.comment_id = m.id
      left join public.message_stars s on s.comment_id = m.id and s.user_id = yo.id
      left join public.chat_reads l on l.user_id = yo.id and l.other_id = m.otro
      left join public.comment_reads r on r.user_id = yo.id and r.task_id = m.task_id
    union all
    select 'pide-' || f.id, 'pide', f.otro, f.sent_by, f.id, f.title, '', coalesce(f.sent_at, f.created_at), null, null, false, false, false from fichas f
    union all
    select 'fin-' || f.id, 'fin', f.otro, f.owner_id, f.id, f.title, '', f.done_at, null, null, false, false, false from fichas f where f.done_at is not null
    union all
    select 'ok-' || f.id, 'ok', f.otro, f.sent_by, f.id, f.title, '', f.ok_at, null, null, false, false, false from fichas f where f.ok_at is not null and f.done_at is not null
  ),
  contado as (select t.*, row_number() over (order by t.creado desc, t.id desc) as n from todo t)
  select c.id, c.tipo, c.otro_id, c.autor_id, c.tarea_id, c.titulo, c.texto, c.creado, c.responde_a, c.segundos,
         c.destacado, c.sin_leer, c.regreso
    from contado c
   where c.n <= 900 or c.destacado
   order by c.creado desc, c.id desc
$$;

-- ── 5. «Le falta»: el porqué queda marcado ─────────────────────────
-- El trigger lo marca al regresar, sin copiar otra vez regresar_ficha(): es el primer mensaje que
-- el remitente escribe en la misma transacción en que la ficha deja Hecho.
create function privado.marcar_regreso()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.task_id is not null and new.kind = 'message' and exists (
       select 1 from public.tasks t
        where t.id = new.task_id and t.sent_by = new.author_id and t.needs_ok and t.col = 'doing'
          and t.updated_at = now() and t.done_at is null) then
    new.returned := true;
  end if;
  return new;
end;
$$;
revoke all on function privado.marcar_regreso() from public;
create trigger marcar_regreso before insert on public.comments
  for each row execute function privado.marcar_regreso();

-- ── 6. Cambiar algo que pedí ───────────────────────────────────────
-- Quien la envió corrige el título, las notas, la fecha y si la revisa. Lo demás (columna, avance,
-- estatus) es de quien la hace.
create function public.editar_enviada(p_tarea uuid, p_cambios jsonb)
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
  if p_cambios ? 'title' and btrim(coalesce(p_cambios ->> 'title', '')) = '' then
    raise exception 'El título no puede quedar vacío' using errcode = '22023';
  end if;
  if p_cambios ? 'needs_ok' and v_tarea.col = 'done' then
    raise exception 'Ya la terminó' using errcode = '55000';
  end if;
  update public.tasks
     set title    = case when p_cambios ? 'title' then btrim(p_cambios ->> 'title') else title end,
         notes    = case when p_cambios ? 'notes' then coalesce(p_cambios ->> 'notes', '') else notes end,
         due_on   = case when p_cambios ? 'due_on' then (p_cambios ->> 'due_on')::date else due_on end,
         needs_ok = case when p_cambios ? 'needs_ok' then coalesce((p_cambios ->> 'needs_ok')::boolean, false) else needs_ok end,
         updated_at = now()
   where id = p_tarea;
end;
$$;

revoke all on function public.escribirle(uuid, text, uuid, uuid, text, text, integer), public.leer_chat(uuid, uuid),
  public.mi_chat(), public.editar_enviada(uuid, jsonb) from public, anon;
grant execute on function public.escribirle(uuid, text, uuid, uuid, text, text, integer), public.leer_chat(uuid, uuid),
  public.mi_chat(), public.editar_enviada(uuid, jsonb) to authenticated, service_role;

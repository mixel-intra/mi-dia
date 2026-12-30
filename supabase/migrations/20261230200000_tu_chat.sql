-- Tu chat (docs/02, sección 52; decisiones 261 a 266).
--
-- Lo que me mando a mí vive en `comments` como cualquier mensaje directo, de mí para mí: así trae
-- fotos, archivos, ligas y notas de voz, y llega al momento a mis otros equipos. Los temas son una
-- tabla aparte y solo los veo yo.

-- ── 1. Temas ───────────────────────────────────────────────────────
create table public.topics (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.users(id) on delete cascade on update cascade,
  name       text not null check (name = btrim(name) and length(name) between 1 and 24),
  created_at timestamptz not null default now()
);
create unique index topics_un_nombre on public.topics (user_id, lower(name));
alter table public.topics enable row level security;
revoke all on public.topics from anon, authenticated;
grant select, delete on public.topics to authenticated;
grant insert (id, name) on public.topics to authenticated;
grant update (name) on public.topics to authenticated;
create policy "ver mis temas" on public.topics for select to authenticated using (user_id = (select auth.uid()));
create policy "crear mis temas" on public.topics for insert to authenticated with check (user_id = (select auth.uid()));
create policy "cambiar mis temas" on public.topics for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "eliminar mis temas" on public.topics for delete to authenticated using (user_id = (select auth.uid()));

-- ── 2. De mí para mí ───────────────────────────────────────────────
-- `topic_id`: su tema. `became`: el pendiente que salió de aquí. `checked`: renglones palomeados
-- de una lista (un mensaje de varios renglones), contando desde cero.
alter table public.comments
  drop constraint comments_no_a_mi,
  add column topic_id uuid references public.topics(id) on delete set null,
  add column became   uuid references public.tasks(id) on delete set null,
  add column checked  smallint[] not null default '{}',
  add constraint comments_lo_de_mi_chat check (
    (topic_id is null and became is null and checked = '{}') or (to_user is not null and to_user = author_id));
create index comments_de_tema on public.comments (topic_id) where topic_id is not null;
create index comments_hecho_pendiente on public.comments (became) where became is not null;

-- La foto de un mensaje se queda en el chat y también va en su pendiente: es el mismo archivo, así
-- que su ruta puede estar dos veces. ruta_mia() sigue sin dejar usar una ruta que ya es de algo.
alter table public.attachments drop constraint attachments_path_key, drop constraint attachments_thumb_key;
create index attachments_ruta on public.attachments (path);
create index attachments_miniatura on public.attachments (thumb) where thumb is not null;

-- Lo mismo de antes, y ahora también a mí.
create or replace function public.escribirle(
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
  if p_otro is null or not exists (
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

  if v_tarea is not null and p_otro = v_yo then
    raise exception 'Tu chat no es de una ficha' using errcode = '22023';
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

-- Lo mío no va en mi_chat(): tiene su propia lectura y no le quita lugar a las demás personas.
create or replace function public.mi_chat()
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
      from yo join public.comments c on c.to_user is not null and c.to_user <> c.author_id and (c.author_id = yo.id or c.to_user = yo.id)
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

create function public.mis_notas()
returns table (id uuid, texto text, creado timestamptz, segundos smallint, tema_id uuid, tarea_id uuid, palomeados smallint[])
language sql stable security definer set search_path = ''
as $$
  select c.id, c.body, c.created_at, v.seconds, c.topic_id, c.became, c.checked
    from public.comments c
    left join public.voice_notes v on v.comment_id = c.id
   where c.author_id = (select auth.uid()) and c.to_user = c.author_id and c.kind = 'message'
   order by c.created_at desc, c.id desc
   limit 1000
$$;

-- ── 3. Cambiarlo ───────────────────────────────────────────────────
-- Todo sobre varios a la vez: o cambian todos o ninguno.
create function privado.son_notas_mias(p_mensajes uuid[])
returns void language plpgsql stable security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if coalesce(cardinality(p_mensajes), 0) not between 1 and 200 then
    raise exception 'Elige entre 1 y 200 mensajes' using errcode = '22023';
  end if;
  if exists (
       select 1 from unnest(p_mensajes) as m(id)
        where not exists (select 1 from public.comments c
                           where c.id = m.id and c.author_id = (select auth.uid()) and c.to_user = c.author_id)) then
    raise exception 'No existe ese mensaje' using errcode = 'P0002';
  end if;
end;
$$;

-- Sin `p_tema`, se queda sin tema.
create function public.poner_tema(p_mensajes uuid[], p_tema uuid default null)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.son_notas_mias(p_mensajes);
  if p_tema is not null and not exists (select 1 from public.topics t where t.id = p_tema and t.user_id = (select auth.uid())) then
    raise exception 'No existe ese tema' using errcode = 'P0002';
  end if;
  update public.comments set topic_id = p_tema where id = any (p_mensajes);
end;
$$;

create function public.palomear_nota(p_mensaje uuid, p_renglones smallint[])
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.son_notas_mias(array[p_mensaje]);
  update public.comments c
     set checked = coalesce((select array_agg(distinct n order by n) from unnest(p_renglones) as r(n)
                              where n between 0 and cardinality(string_to_array(c.body, E'\n')) - 1), '{}')
   where c.id = p_mensaje;
end;
$$;

-- Estos mensajes son ahora un pendiente mío; sus fotos y archivos van con él.
create function public.notas_a_pendiente(p_mensajes uuid[], p_tarea uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.son_notas_mias(p_mensajes);
  if not exists (select 1 from public.tasks t where t.id = p_tarea and t.owner_id = (select auth.uid())) then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  update public.comments set became = p_tarea where id = any (p_mensajes);
  insert into public.attachments (task_id, uploaded_by, name, mime, bytes, width, height, path, thumb)
  select p_tarea, a.uploaded_by, a.name, a.mime, a.bytes, a.width, a.height, a.path, a.thumb
    from public.attachments a join public.comments c on c.id = a.comment_id
   where a.comment_id = any (p_mensajes)
     and not exists (select 1 from public.attachments ya where ya.task_id = p_tarea and ya.path = a.path)
   order by c.created_at;
end;
$$;

-- Son míos: se eliminan cuando sea, no solo en los primeros 15 minutos.
create function public.eliminar_notas(p_mensajes uuid[])
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform privado.son_notas_mias(p_mensajes);
  delete from public.comments where id = any (p_mensajes);
end;
$$;

revoke all on function privado.son_notas_mias(uuid[]) from public;
revoke all on function public.mis_notas(), public.poner_tema(uuid[], uuid), public.palomear_nota(uuid, smallint[]),
  public.notas_a_pendiente(uuid[], uuid), public.eliminar_notas(uuid[]) from public, anon;
grant execute on function public.mis_notas(), public.poner_tema(uuid[], uuid), public.palomear_nota(uuid, smallint[]),
  public.notas_a_pendiente(uuid[], uuid), public.eliminar_notas(uuid[]) to authenticated;

-- Adjuntos y vista previa de ligas (docs/02, sección 38; decisiones 226 a 230).
--
-- Los archivos viven en Storage, en un espacio privado; aquí solo queda qué son y de quién. La base
-- gratis trae 500 MB y el almacén 1 GB aparte. Cada archivo se guarda en «<quien lo sube>/<uuid>».
-- Un archivo es de un mensaje o de una ficha: lo abre quien puede leer ese mensaje o esa ficha.
--
-- Borrar la fila no borra el archivo (Storage solo borra por su API). Lo que se queda sin fila lo
-- limpia la app de quien lo subió, con archivos_sueltos().

-- ── 1. El espacio ──────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('adjuntos', 'adjuntos', false, 10485760)  -- 10 MB por archivo
on conflict (id) do nothing;

-- ── 2. Tablas ──────────────────────────────────────────────────────
create table public.attachments (
  id          uuid primary key default gen_random_uuid(),
  comment_id  uuid unique references public.comments(id) on delete cascade,
  task_id     uuid references public.tasks(id) on delete cascade,
  uploaded_by uuid not null references public.users(id) on delete cascade on update cascade,
  name        text not null check (length(name) between 1 and 200),
  mime        text not null check (length(mime) between 1 and 120),
  bytes       integer not null check (bytes between 0 and 10485760),
  width       integer check (width between 1 and 20000),
  height      integer check (height between 1 and 20000),
  path        text not null unique,
  thumb       text unique,
  created_at  timestamptz not null default now(),
  constraint attachments_mensaje_o_ficha check ((comment_id is null) <> (task_id is null))
);
create index attachments_de_ficha on public.attachments (task_id) where task_id is not null;

create table public.link_previews (
  comment_id  uuid primary key references public.comments(id) on delete cascade,
  url         text not null check (url ~ '^https?://' and length(url) <= 2000),
  title       text not null check (length(title) between 1 and 200),
  description text not null default '' check (length(description) <= 300),
  thumb       text unique,
  created_at  timestamptz not null default now()
);

alter table public.attachments enable row level security;
alter table public.link_previews enable row level security;
revoke all on public.attachments, public.link_previews from anon, authenticated;
grant select on public.attachments, public.link_previews to authenticated;

-- ── 3. Quién los ve ────────────────────────────────────────────────
create function privado.veo_mensaje(p_comentario uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.comments c
     where c.id = p_comentario
       and (privado.en_conversacion(c.task_id)
            or (c.to_user is not null and (select auth.uid()) in (c.author_id, c.to_user))))
$$;

-- Quien la tiene, quien la pidió y a quien se le pidió el visto bueno.
create function privado.veo_ficha(p_tarea uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tasks t
     where t.id = p_tarea and (select auth.uid()) in (t.owner_id, t.sent_by, t.ok_by))
$$;

create policy "ver los archivos de lo que puedo leer" on public.attachments
  for select to authenticated
  using (case when comment_id is not null then privado.veo_mensaje(comment_id) else privado.veo_ficha(task_id) end);

create policy "ver las ligas de mis mensajes" on public.link_previews
  for select to authenticated using (privado.veo_mensaje(comment_id));

create function privado.veo_archivo(p_ruta text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.attachments a
     where (a.path = p_ruta or a.thumb = p_ruta)
       and case when a.comment_id is not null then privado.veo_mensaje(a.comment_id) else privado.veo_ficha(a.task_id) end)
  or exists (select 1 from public.link_previews l where l.thumb = p_ruta and privado.veo_mensaje(l.comment_id))
$$;

create function privado.archivo_en_uso(p_ruta text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.attachments a where a.path = p_ruta or a.thumb = p_ruta)
      or exists (select 1 from public.link_previews l where l.thumb = p_ruta)
$$;

-- El plan gratis trae 1 GB. Se frena antes de llenarlo: pasarse limita todo el proyecto.
create function privado.hay_espacio()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0) < 950000000
    from storage.objects o where o.bucket_id = 'adjuntos'
$$;

create policy "adjuntos: subir a mi carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'adjuntos' and split_part(name, '/', 1) = (select auth.uid())::text and privado.hay_espacio());
create policy "adjuntos: abrir lo que puedo leer" on storage.objects
  for select to authenticated
  using (bucket_id = 'adjuntos'
    and (privado.veo_archivo(name)
         or (split_part(name, '/', 1) = (select auth.uid())::text and not privado.archivo_en_uso(name))));
-- Solo lo mío que ya nadie usa.
create policy "adjuntos: limpiar lo mío sin usar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'adjuntos' and split_part(name, '/', 1) = (select auth.uid())::text and not privado.archivo_en_uso(name));

-- ── 4. Guardar ─────────────────────────────────────────────────────
-- Una ruta vale si es de mi carpeta, ya se subió y nadie la usa.
create function privado.ruta_mia(p_ruta text)
returns text language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_ruta is null then
    return null;
  end if;
  if split_part(p_ruta, '/', 1) <> (select auth.uid())::text
     or privado.archivo_en_uso(p_ruta)
     or not exists (select 1 from storage.objects o where o.bucket_id = 'adjuntos' and o.name = p_ruta) then
    raise exception 'Ese archivo no se subió' using errcode = '22023';
  end if;
  return p_ruta;
end;
$$;

create function privado.guardar_archivo(p_comentario uuid, p_tarea uuid, p_archivo jsonb)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_ruta text := privado.ruta_mia(p_archivo ->> 'ruta');
  v_id   uuid;
begin
  if v_ruta is null or btrim(coalesce(p_archivo ->> 'nombre', '')) = '' then
    raise exception 'Falta el archivo' using errcode = '22023';
  end if;
  insert into public.attachments (comment_id, task_id, uploaded_by, name, mime, bytes, width, height, path, thumb)
  select p_comentario, p_tarea, (select auth.uid()), left(btrim(p_archivo ->> 'nombre'), 200),
         left(coalesce(nullif(p_archivo ->> 'mime', ''), 'application/octet-stream'), 120),
         coalesce((o.metadata ->> 'size')::integer, 0),
         (p_archivo ->> 'ancho')::integer, (p_archivo ->> 'alto')::integer, v_ruta, privado.ruta_mia(p_archivo ->> 'miniatura')
    from storage.objects o where o.bucket_id = 'adjuntos' and o.name = v_ruta
  returning id into v_id;
  return v_id;
end;
$$;

-- Escribirle a alguien con un archivo o con la vista previa de una liga. escribirle() revisa a quién.
create function public.escribirle_con_adjunto(
  p_otro     uuid,
  p_texto    text,
  p_tarea    uuid default null,
  p_responde uuid default null,
  p_archivo  jsonb default null,
  p_liga     jsonb default null)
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
    -- La liga tiene que estar en lo que se escribió: la vista previa no puede hablar de otra.
    -- Sin «https://»: se puede escribir «we.tl/algo».
    if coalesce(p_liga ->> 'url', '') !~ '^https?://.' or position(regexp_replace(p_liga ->> 'url', '^https?://', '') in v_mensaje.body) = 0 then
      raise exception 'Esa liga no está en el mensaje' using errcode = '22023';
    end if;
    insert into public.link_previews (comment_id, url, title, description, thumb)
    values (v_mensaje.id, p_liga ->> 'url', left(btrim(p_liga ->> 'titulo'), 200), left(btrim(coalesce(p_liga ->> 'descripcion', '')), 300),
            privado.ruta_mia(p_liga ->> 'miniatura'));
  end if;
  return v_mensaje;
end;
$$;

-- Adjuntar a una ficha: quien la tiene o quien la pidió.
create function public.adjuntar_a_ficha(p_tarea uuid, p_archivo jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if not exists (select 1 from public.tasks t where t.id = p_tarea and (select auth.uid()) in (t.owner_id, t.sent_by)) then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  return privado.guardar_archivo(null, p_tarea, p_archivo);
end;
$$;

-- Quitar un archivo de una ficha: quien lo subió o quien la tiene.
create function public.quitar_archivo(p_archivo uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.attachments a
   where a.id = p_archivo and a.task_id is not null
     and (a.uploaded_by = (select auth.uid())
          or exists (select 1 from public.tasks t where t.id = a.task_id and t.owner_id = (select auth.uid())));
  if not found then
    raise exception 'No existe ese archivo' using errcode = 'P0002';
  end if;
end;
$$;

-- ── 5. Limpiar ─────────────────────────────────────────────────────
-- Lo mío que ya nadie usa: se borró su ficha, o no se terminó de mandar. Una hora de gracia para
-- lo que apenas se está subiendo.
create function public.archivos_sueltos()
returns setof text
language sql stable security definer set search_path = ''
as $$
  select o.name from storage.objects o
   where o.bucket_id = 'adjuntos'
     and split_part(o.name, '/', 1) = (select auth.uid())::text
     and o.created_at < now() - interval '1 hour'
     and not privado.archivo_en_uso(o.name)
   limit 200
$$;

-- Las políticas llaman a estas; las demás de privado, solo desde las funciones de arriba.
revoke all on function privado.veo_mensaje(uuid), privado.veo_ficha(uuid), privado.veo_archivo(text), privado.archivo_en_uso(text),
  privado.hay_espacio(), privado.ruta_mia(text), privado.guardar_archivo(uuid, uuid, jsonb) from public;
grant execute on function privado.veo_mensaje(uuid), privado.veo_ficha(uuid), privado.veo_archivo(text), privado.archivo_en_uso(text),
  privado.hay_espacio() to authenticated;
revoke all on function public.escribirle_con_adjunto(uuid, text, uuid, uuid, jsonb, jsonb), public.adjuntar_a_ficha(uuid, jsonb),
  public.quitar_archivo(uuid), public.archivos_sueltos() from public, anon;
grant execute on function public.escribirle_con_adjunto(uuid, text, uuid, uuid, jsonb, jsonb), public.adjuntar_a_ficha(uuid, jsonb),
  public.quitar_archivo(uuid), public.archivos_sueltos() to authenticated;

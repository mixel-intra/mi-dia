-- Notas de voz en la conversación (pedido del 6 dic 2026, decisión 178).
-- Una nota de voz es un mensaje normal de la conversación («Nota de voz») con su audio
-- aparte. Así cuenta como mensaje, avisa en la campana y se lee como siempre; el audio solo
-- se baja cuando alguien lo quiere oír. Se va con la ficha (on delete cascade).
--
-- El audio vive en la base, no en Storage: hasta 2 minutos y 3 MB por nota, entre las pocas
-- personas del equipo. Mismos permisos que la conversación: remitente y dueño de la ficha.

create table public.voice_notes (
  comment_id uuid primary key references public.comments(id) on delete cascade,
  seconds    smallint not null check (seconds between 1 and 120),
  mime       text not null check (mime in ('audio/webm', 'audio/mp4', 'audio/ogg')),
  audio      bytea not null check (octet_length(audio) between 1 and 3000000)
);

alter table public.voice_notes enable row level security;

-- Se ve cuánto dura si se ve el mensaje (la RLS de comments decide). El audio no se lee de
-- la tabla: lo entrega nota_de_voz().
create policy "ver las notas de voz de mis conversaciones" on public.voice_notes
  for select to authenticated
  using (exists (select 1 from public.comments c where c.id = comment_id));

revoke all on public.voice_notes from anon, authenticated;
grant select (comment_id, seconds) on public.voice_notes to authenticated;

-- Mandar una nota: crea el mensaje y guarda el audio, o nada. Solo remitente y dueño.
create function public.mandar_nota_de_voz(p_tarea uuid, p_audio text, p_mime text, p_segundos integer)
returns public.comments
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo      uuid := (select auth.uid());
  v_audio   bytea;
  v_mensaje public.comments;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if not privado.en_conversacion(p_tarea) then
    raise exception 'No existe esa ficha' using errcode = 'P0002';
  end if;
  if p_mime is null or p_mime not in ('audio/webm', 'audio/mp4', 'audio/ogg') then
    raise exception 'Ese audio no se puede guardar' using errcode = '22023';
  end if;
  if p_segundos is null or p_segundos < 1 or p_segundos > 120 then
    raise exception 'La nota dura hasta 2 minutos' using errcode = '22023';
  end if;
  begin
    v_audio := decode(coalesce(p_audio, ''), 'base64');
  exception when others then
    raise exception 'Ese audio no se puede guardar' using errcode = '22023';
  end;
  if octet_length(v_audio) < 1 or octet_length(v_audio) > 3000000 then
    raise exception 'La nota pesa demasiado' using errcode = '22023';
  end if;
  insert into public.comments (task_id, author_id, kind, body)
  values (p_tarea, v_yo, 'message', 'Nota de voz')
  returning * into v_mensaje;
  insert into public.voice_notes (comment_id, seconds, mime, audio)
  values (v_mensaje.id, p_segundos, p_mime, v_audio);
  return v_mensaje;
end;
$$;

-- Oír una nota: el audio en base64, solo para quien está en esa conversación.
create function public.nota_de_voz(p_comentario uuid)
returns table (mime text, audio text)
language sql stable security definer set search_path = ''
as $$
  select v.mime, encode(v.audio, 'base64')
    from public.voice_notes v
    join public.comments c on c.id = v.comment_id
   where v.comment_id = p_comentario
     and (select auth.uid()) is not null
     and privado.en_conversacion(c.task_id)
$$;

revoke all on function public.mandar_nota_de_voz(uuid, text, text, integer) from public, anon;
revoke all on function public.nota_de_voz(uuid) from public, anon;
grant execute on function public.mandar_nota_de_voz(uuid, text, text, integer) to authenticated;
grant execute on function public.nota_de_voz(uuid) to authenticated;

-- Editar y eliminar lo que escribí, hasta 15 minutos después (docs/02, sección 46; decisión 247).
alter table public.comments add column edited_at timestamptz;

-- Mi mensaje, si todavía se puede cambiar. Un minuto de gracia: eliminar espera a que se quite
-- «Deshacer», y el reloj de cada equipo no es exacto.
create function privado.mensaje_por_cambiar(p_mensaje uuid)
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
   for update;
  if not found then
    raise exception 'No existe ese mensaje' using errcode = 'P0002';
  end if;
  if v_mensaje.created_at < now() - interval '16 minutes' then
    raise exception 'Ya pasaron 15 minutos' using errcode = '22023';
  end if;
  return v_mensaje;
end;
$$;
revoke all on function privado.mensaje_por_cambiar(uuid) from public;

create function public.editar_mensaje(p_mensaje uuid, p_texto text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_mensaje public.comments := privado.mensaje_por_cambiar(p_mensaje);
  v_texto   text := btrim(coalesce(p_texto, ''));
begin
  if v_texto = '' or length(v_texto) > 2000 then
    raise exception 'Escribe algo (hasta 2000 letras)' using errcode = '22023';
  end if;
  if exists (select 1 from public.voice_notes v where v.comment_id = p_mensaje) then
    raise exception 'Una nota de voz no se edita' using errcode = '22023';
  end if;
  if v_texto = v_mensaje.body then
    return;
  end if;
  update public.comments set body = v_texto, edited_at = now() where id = p_mensaje;
  -- La vista previa se va si su liga ya no está.
  delete from public.link_previews l
   where l.comment_id = p_mensaje and position(regexp_replace(l.url, '^https?://', '') in v_texto) = 0;
  update public.notifications n set body = v_texto
   where n.task_id = v_mensaje.task_id and n.actor_id = v_mensaje.author_id
     and n.kind in ('comment', 'reply') and n.body = v_mensaje.body;
end;
$$;

-- Se va para los dos, con su nota de voz, su archivo y su liga. El porqué de «Le falta» se queda:
-- explica por qué regresó la ficha.
create function public.eliminar_mensaje(p_mensaje uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_mensaje public.comments := privado.mensaje_por_cambiar(p_mensaje);
begin
  if v_mensaje.returned then
    raise exception 'Ese mensaje dice por qué regresó la ficha' using errcode = '22023';
  end if;
  delete from public.notifications n
   where n.task_id = v_mensaje.task_id and n.actor_id = v_mensaje.author_id
     and n.kind in ('comment', 'reply') and n.body = v_mensaje.body;
  delete from public.comments where id = p_mensaje;
end;
$$;

revoke all on function public.editar_mensaje(uuid, text), public.eliminar_mensaje(uuid) from public, anon;
grant execute on function public.editar_mensaje(uuid, text), public.eliminar_mensaje(uuid) to authenticated;

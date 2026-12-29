-- Reaccionar a un mensaje (docs/02, sección 48; decisión 250).
--
-- Vive en el propio mensaje, {persona: reacción}: una por persona. Así llega al momento por el mismo
-- aviso en vivo de los mensajes. No es un mensaje nuevo: ni notifica ni cuenta como sin leer.
alter table public.comments add column reactions jsonb;

-- Sin `p_reaccion`, quita la mía.
create function public.reaccionar(p_mensaje uuid, p_reaccion text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo text := (select auth.uid())::text;
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if p_reaccion is not null and p_reaccion not in ('❤️', '👍', '🎉', '👀', '🚀', '🙏', 'claude') then
    raise exception 'Esa reacción no existe' using errcode = '22023';
  end if;
  update public.comments c
     set reactions = nullif(
           case when p_reaccion is null then coalesce(c.reactions, '{}') - v_yo
                else coalesce(c.reactions, '{}') || jsonb_build_object(v_yo, p_reaccion) end, '{}'::jsonb)
   where c.id = p_mensaje and c.kind = 'message' and privado.veo_mensaje(c.id);
  if not found then
    raise exception 'No existe ese mensaje' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.reaccionar(uuid, text) from public, anon;
grant execute on function public.reaccionar(uuid, text) to authenticated;

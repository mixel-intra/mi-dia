-- Tu chat, con lo mismo que los demás (docs/02, sección 53; decisión 295).
--
-- 1. Lo que me mandé a mí se edita cuando sea: nadie más lo leyó. Los demás mensajes siguen con 15 minutos.
-- 2. mis_notas() también dice a qué responde cada uno y si lo destaqué.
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

-- Cambia lo que regresa: hay que crearla de nuevo.
drop function public.mis_notas();
create function public.mis_notas()
returns table (id uuid, texto text, creado timestamptz, segundos smallint, tema_id uuid, tarea_id uuid, palomeados smallint[], responde_a uuid, destacado boolean)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.body, c.created_at, v.seconds, c.topic_id, c.became, c.checked, c.reply_to,
         exists (select 1 from public.message_stars s where s.comment_id = c.id and s.user_id = c.author_id)
    from public.comments c
    left join public.voice_notes v on v.comment_id = c.id
   where c.author_id = (select auth.uid()) and c.to_user = c.author_id and c.kind = 'message'
   order by c.created_at desc, c.id desc
   limit 1000
$$;
revoke all on function public.mis_notas() from public, anon;
grant execute on function public.mis_notas() to authenticated;

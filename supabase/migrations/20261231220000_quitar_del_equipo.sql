-- Quitar a una persona del equipo con todo lo suyo (docs/02, sección 59; decisión 311).
-- No se puede deshacer. No la llama la app: cada baja es una migración, y corre completa o no corre.
create function privado.quitar_del_equipo(p_correo text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  select id into v_id from public.users where email = lower(p_correo) for update;
  if v_id is null then
    raise exception 'Nadie del equipo tiene ese correo' using errcode = 'P0002';
  end if;

  -- Sus fichas: las de su tablero, vengan de quien vengan, y las que envió. Su conversación, sus
  -- avisos, sus archivos y lo apartado se van con ellas.
  delete from public.tasks where owner_id = v_id or sent_by = v_id;

  -- Lo que se queda es de otros. Si le pidieron un visto bueno, ya no se espera.
  update public.tasks set needs_ok = false where ok_by = v_id and ok_at is null;
  update public.tasks set created_by = owner_id where created_by = v_id;
  delete from public.nudges where v_id in (from_user, to_user);
  delete from public.notifications where actor_id = v_id;
  delete from public.task_events where v_id in (actor_id, to_user);
  delete from public.task_log where author_id = v_id;

  -- Sus mensajes: en fichas, de persona a persona y en grupos.
  delete from public.comments where v_id in (author_id, to_user);
  update public.comments set reactions = nullif(reactions - v_id::text, '{}'::jsonb) where reactions ? v_id::text;
  update public.comments set mentions = array_remove(mentions, v_id) where v_id = any (mentions);

  -- Los grupos siguen sin su nombre; el que se queda sin gente se borra, como al salir.
  update public.group_events set what = jsonb_set(what, '{a}', (what -> 'a') - v_id::text) where what -> 'a' ? v_id::text;
  delete from public.group_events where what -> 'a' = '[]'::jsonb;
  delete from public.group_members where user_id = v_id;
  delete from public.groups g where not exists (select 1 from public.group_members m where m.group_id = g.id);
  update public.chat_prefs set pinned = array_remove(pinned, v_id), muted = array_remove(muted, v_id)
   where v_id = any (pinned) or v_id = any (muted);

  -- Lo demás (plan, etiquetas, calendario, equipos con notificaciones) cuelga de su fila. Sin su
  -- cuenta, sus sesiones dejan de valer.
  delete from public.users where id = v_id;
  delete from auth.users where id = v_id;
end;
$$;
revoke all on function privado.quitar_del_equipo(text) from public;

select privado.quitar_del_equipo('david@intralabs.ai');

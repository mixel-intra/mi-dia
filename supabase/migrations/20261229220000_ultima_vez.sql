-- La última vez que alguien estuvo en Mi día (docs/02, sección 47; decisión 249).
--
-- La sección 41 guardaba la hora sin enseñarla. Ahora el perfil de una persona la dice («Hace 12 min»),
-- solo a su equipo y de una en una; la tabla sigue cerrada.
create function public.ultima_vez(p_persona uuid)
returns timestamptz
language sql stable security definer set search_path = ''
as $$
  select p.seen_at from public.presence p join public.users u on u.id = p.user_id
   where p.user_id = p_persona and u.workspace_id = (select privado.mi_workspace());
$$;
revoke all on function public.ultima_vez(uuid) from public, anon;
grant execute on function public.ultima_vez(uuid) to authenticated;

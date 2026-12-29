-- Configuración (docs/02, sección 49; decisiones 253 y 254).
--
-- 1. El estado («¿En qué andas hoy?») dura lo que elijo: hoy, 3 días, 1 semana o siempre (0).
--    No se borra: pasado su día, la app ya no lo enseña. Lo que ya estaba escrito se queda.
-- 2. El color de los globos de mi chat. Vacío = los de siempre. Solo cambia lo que veo yo.
alter table public.users
  add column status_days smallint not null default 0 check (status_days in (0, 1, 3, 7)),
  add column status_on   date,
  add column bubbles     text     not null default '' check (bubbles ~ '^([a-z]{3,10}-[0-9]{1,3} [a-z]{3,10}-[0-9]{1,3})?$');
grant update (bubbles) on public.users to authenticated;

-- El día en que empieza a contar lo pone la base, en la zona de la persona.
create function public.poner_estado(p_texto text, p_dias smallint default 0)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
begin
  if v_yo is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  update public.users
     set status = left(btrim(coalesce(p_texto, '')), 60), status_days = coalesce(p_dias, 0), status_on = public.hoy()
   where id = v_yo;
end;
$$;
revoke all on function public.poner_estado(text, smallint) from public, anon;
grant execute on function public.poner_estado(text, smallint) to authenticated;

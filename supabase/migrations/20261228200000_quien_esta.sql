-- Quién está en Mi día (docs/02, sección 41; decisión 237).
--
-- La app avisa cada minuto mientras alguien la usa. La hora se queda aquí: a los demás solo se les
-- dice quién está ahora, nunca desde cuándo ni cuándo se fue.
create table public.presence (
  user_id uuid primary key references public.users (id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table public.presence enable row level security;
revoke all on public.presence from anon, authenticated;

-- Con `p_aqui`, además avisa que estoy. Regresa a quienes de mi equipo están ahora, sin mí.
create function public.quien_esta(p_aqui boolean)
returns setof uuid
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if p_aqui then
    insert into public.presence (user_id) values ((select auth.uid()))
    on conflict (user_id) do update set seen_at = now();
  end if;
  return query
    select p.user_id from public.presence p join public.users u on u.id = p.user_id
     where u.workspace_id = (select privado.mi_workspace())
       and p.user_id <> (select auth.uid())
       and p.seen_at > now() - interval '150 seconds';
end;
$$;
revoke all on function public.quien_esta(boolean) from public, anon;
grant execute on function public.quien_esta(boolean) to authenticated;

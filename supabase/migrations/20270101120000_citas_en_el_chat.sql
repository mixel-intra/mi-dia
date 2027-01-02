-- Una cita entre gente del equipo le llega a cada invitado como mensaje de quien la hizo
-- (docs/02, sección 66; decisión 322). Es un mensaje normal (`comments`) con la cita al lado.

-- Las que se hicieron antes de tener esto no se avisan.
alter table public.workspaces add column invites_from timestamptz not null default now();

-- Una por cita y persona. Si se elimina el mensaje, la fila se queda: así no se vuelve a avisar.
create table public.invites (
  uid        text not null check (length(uid) between 1 and 400),
  from_id    uuid not null references public.users(id) on delete cascade on update cascade,
  to_id      uuid not null references public.users(id) on delete cascade on update cascade,
  comment_id uuid unique references public.comments(id) on delete set null,
  title      text not null check (length(title) between 1 and 200),
  starts_at  timestamptz not null,
  all_day    boolean not null default false,
  ends_at    timestamptz not null,
  repeats    boolean not null default false,
  cancelled  boolean not null default false,
  primary key (uid, to_id),
  check (from_id <> to_id)
);
create index invites_de_alguien on public.invites (from_id);
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;

-- Lo que mi calendario dice de las citas recientes. Quien organiza le avisa a sus invitados; un
-- invitado solo puede anotar la suya. Regresa cuántas son nuevas.
create function public.anotar_citas(p_citas jsonb)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  v_yo      uuid := (select auth.uid());
  v_equipo  public.workspaces;
  v_cita    jsonb;
  v_uid     text;
  v_titulo  text;
  v_de      uuid;
  v_para    uuid;
  v_mensaje uuid;
  v_nuevas  integer := 0;
begin
  select w.* into v_equipo from public.users u join public.workspaces w on w.id = u.workspace_id where u.id = v_yo;
  if not found then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if jsonb_typeof(p_citas) is distinct from 'array' or jsonb_array_length(p_citas) > 300 then
    raise exception 'Esas citas no se pueden leer' using errcode = '22023';
  end if;
  for v_cita in select x from jsonb_array_elements(p_citas) x loop
    v_uid := v_cita ->> 'uid';
    if (v_cita ->> 'cancelada')::boolean then
      -- Al quitarla de mi calendario también me llega como cancelada: solo cuenta la de quien la hizo.
      update public.invites i set cancelled = true where i.uid = v_uid and i.from_id = v_yo and not i.cancelled;
      continue;
    end if;
    v_titulo := left(coalesce(nullif(btrim(v_cita ->> 'titulo'), ''), 'Junta'), 200);
    v_de := null;
    select u.id into v_de from public.users u
     where u.workspace_id = v_equipo.id and lower(u.email) in (lower(v_cita ->> 'organiza'), lower(v_cita ->> 'creo'))
     order by (lower(u.email) = lower(v_cita ->> 'organiza')) desc nulls last limit 1;
    continue when v_de is null;
    for v_para in
      select u.id from public.users u
       where u.workspace_id = v_equipo.id and u.id <> v_de
         and (v_de = v_yo or u.id = v_yo)
         and (lower(u.email) in (select lower(e) from jsonb_array_elements_text(v_cita -> 'invitados') e)
              or (u.id = v_yo and (v_cita ->> 'voy')::boolean))
    loop
      update public.invites i
         set title = v_titulo, starts_at = (v_cita ->> 'inicia')::timestamptz, ends_at = (v_cita ->> 'termina')::timestamptz,
             all_day = (v_cita ->> 'todo')::boolean, repeats = (v_cita ->> 'repite')::boolean, cancelled = false
       where i.uid = v_uid and i.to_id = v_para and i.from_id = v_de;
      continue when found;
      continue when (v_cita ->> 'creada')::timestamptz < greatest(v_equipo.invites_from, now() - interval '7 days')
        or ((v_cita ->> 'termina')::timestamptz < now() and not (v_cita ->> 'repite')::boolean);
      insert into public.invites (uid, from_id, to_id, title, starts_at, ends_at, all_day, repeats)
      values (v_uid, v_de, v_para, v_titulo, (v_cita ->> 'inicia')::timestamptz, (v_cita ->> 'termina')::timestamptz,
              (v_cita ->> 'todo')::boolean, (v_cita ->> 'repite')::boolean)
      on conflict do nothing;
      continue when not found;
      insert into public.comments (to_user, author_id, kind, body)
      values (v_para, v_de, 'message', 'Te invité a una cita: ' || v_titulo)
      returning id into v_mensaje;
      update public.invites i set comment_id = v_mensaje where i.uid = v_uid and i.to_id = v_para;
      if v_de <> v_yo then
        -- La encontró quien la recibe: ya la está viendo.
        delete from public.push_queue q where q.comment_id = v_mensaje;
      end if;
      v_nuevas := v_nuevas + 1;
    end loop;
  end loop;
  return v_nuevas;
end;
$$;

-- Las de mis chats, con lo que dicen hoy.
create function public.mis_citas()
returns table (mensaje_id uuid, cita jsonb)
language sql stable security definer set search_path = ''
as $$
  select i.comment_id,
         jsonb_build_object('titulo', i.title, 'inicia', i.starts_at, 'termina', i.ends_at, 'todo', i.all_day,
                            'repite', i.repeats, 'cancelada', i.cancelled)
    from public.invites i
   where i.comment_id is not null and (select auth.uid()) in (i.from_id, i.to_id)
$$;

revoke all on function public.anotar_citas(jsonb), public.mis_citas() from public, anon;
grant execute on function public.anotar_citas(jsonb), public.mis_citas() to authenticated, service_role;

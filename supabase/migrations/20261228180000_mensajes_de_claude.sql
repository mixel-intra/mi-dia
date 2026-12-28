-- Mensajes escritos con Claude (docs/02, sección 39; decisión 235).
--
-- El token que usa el conector trae `client_id` (lo pone Supabase al dar permiso a una app); el de
-- la página no. La marca la pone la base, así que no se puede fingir ni quitar desde fuera.
alter table public.comments add column by_claude boolean not null default false;

create function privado.marcar_claude()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  new.by_claude := new.kind = 'message'
    and coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'client_id', '') <> '';
  return new;
end;
$$;
revoke all on function privado.marcar_claude() from public;
create trigger marcar_claude before insert on public.comments
  for each row execute function privado.marcar_claude();

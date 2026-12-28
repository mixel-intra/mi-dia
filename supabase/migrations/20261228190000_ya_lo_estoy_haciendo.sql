-- «Ya lo estoy haciendo» (docs/02, sección 40; decisión 236): desde cuándo, o nulo.
-- Solo cuenta en Hoy: la app la quita al cambiar de columna. Es de quien tiene la ficha; quien la
-- pidió no la ve (enviados() no la regresa).
alter table public.tasks add column doing_at timestamptz;
grant update (doing_at) on public.tasks to authenticated;

-- Enviados enseña el detalle de la ficha (decisión 153, cierra C-P14): quien la envió puede
-- volver a leer las notas y la entrega deseada de lo que mandó, aunque ya sea de otra persona.

drop function public.enviados();
create function public.enviados()
returns table (
  id               uuid,
  owner_id         uuid,
  title            text,
  col              public.task_col,
  since_on         date,
  done_on          date,
  sent_at          timestamptz,
  status_text      text,
  status_at        timestamptz,
  progress         smallint,
  needs_ok         boolean,
  ok_at            timestamptz,
  progress_from    smallint,
  progress_from_on date,
  label_id         uuid,
  notes            text,
  due_on           date
)
language sql stable security definer set search_path = ''
as $$
  select t.id, t.owner_id, t.title, t.col, t.since_on, t.done_on, t.sent_at,
         t.status_text, t.status_at, t.progress, t.needs_ok, t.ok_at, t.progress_from, t.progress_from_on,
         tl.label_id, t.notes, t.due_on
    from public.tasks t
    left join public.task_labels tl on tl.task_id = t.id and tl.user_id = (select auth.uid())
   where t.sent_by = (select auth.uid())
   order by t.sent_at desc
$$;
revoke all on function public.enviados() from public, anon;
grant execute on function public.enviados() to authenticated, service_role;

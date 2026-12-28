-- «Visto» en el chat por persona (docs/02, sección 39; decisión 233).
--
-- chat_reads y comment_reads son de cada quien (RLS). Esto solo dice hasta qué hora leyó la otra
-- persona lo que hay entre los dos: todo el chat (sin tarea) o una ficha.
create function public.mis_vistos()
returns table (otro_id uuid, tarea_id uuid, hasta timestamptz)
language sql stable security definer set search_path = ''
as $$
  with yo as (select (select auth.uid()) as id)
  select r.user_id, null::uuid, r.last_read_at
    from yo join public.chat_reads r on r.other_id = yo.id
  union all
  select r.user_id, t.id, r.last_read_at
    from yo
    join public.tasks t on t.sent_by is not null and t.sent_by <> t.owner_id and yo.id in (t.owner_id, t.sent_by)
    join public.comment_reads r
      on r.task_id = t.id and r.user_id = case when t.owner_id = yo.id then t.sent_by else t.owner_id end
   where exists (select 1 from public.comments c where c.task_id = t.id and c.author_id = yo.id and c.kind = 'message')
$$;
revoke all on function public.mis_vistos() from public, anon;
grant execute on function public.mis_vistos() to authenticated, service_role;

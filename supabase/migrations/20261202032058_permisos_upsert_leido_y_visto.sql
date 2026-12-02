-- Arreglo: abrir Enviados o una conversación daba «permission denied».
--
-- La app guarda «hasta dónde leí» (comment_reads) y «lo que vi de mis enviados» (sent_views)
-- con upsert de supabase-js. PostgREST lo convierte en
--   insert ... on conflict (...) do update set <todas las columnas que manda>
-- y eso incluye las llaves (task_id, user_id). La migración de cuentas y permisos solo dio
-- permiso de update en last_read_at y en seen_col/seen_at, así que la base rechazaba el
-- upsert completo en cuanto la fila ya existía (y en sent_views ya existe desde que se envía).
--
-- Se da permiso de update también en las llaves. No abre nada nuevo: las políticas RLS siguen
-- exigiendo que la fila sea mía, y su `with check` impide pasarla a una ficha ajena.

grant update (task_id, user_id) on public.comment_reads to authenticated;
grant update (task_id, user_id) on public.sent_views to authenticated;

-- sent_views ya revisa privado.es_remitente(task_id) al actualizar. comment_reads solo revisaba
-- el usuario: ahora que task_id se puede escribir, también exige estar en la conversación.
drop policy "actualizar hasta dónde leí" on public.comment_reads;
create policy "actualizar hasta dónde leí" on public.comment_reads
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and privado.en_conversacion(task_id));

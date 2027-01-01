# 05 · Modelo de datos

El esquema **vigente** está en `supabase/migrations/` (Supabase / PostgreSQL) y se prueba con `pnpm db:probar`. `db/schema.sql` es la propuesta original de Eyder, de la que salió; ya no se actualiza.

## Cómo guarda hoy el prototipo (para traducir)

Un objeto en `localStorage` con un tablero por persona:

```
state = {
  me: 'eyder',                       // quién está viendo
  view: 'full' | 'compact',
  boards: {
    [personaId]: {
      cols: { inbox: [task], todo: [task], doing: [task], review: [task], done: [task] },
      plan: { date, ids: [taskId], closed } | null,
      carry: [taskId],               // las que dejó "para mañana" al cerrar
      history: [{ date, planned, done, extra }],
      prompted: 'YYYY-MM-DD',        // día en que ya se le abrió el plan solo
      sentSeen: { [taskId]: columna },   // última columna que vio en Enviados
      adv: { 'YYYY-MM-DD': 1 }       // días en que subió algún avance
    }
  }
}

task = {
  id, title, notes, tag, prio: 'baja'|'media'|'alta', due: 'YYYY-MM-DD'|'',
  prev,                 // columna de la que venía al marcarse hecha
  doneAt, since,        // fechas locales
  from, sentAt,         // quién la envió y cuándo
  isNew,                // recién llegada a Recibidos, sin abrir
  status,               // último estatus (texto)
  log: [{ text, at, col }],                    // historial de estatus y avances
  comments: [{ by, text, at, nudge? }],        // conversación; nudge = línea de toque
  seen: { [personaId]: n },                    // cuántos mensajes ha leído cada quien
  nudge: { by, day, seen } | null,             // toque activo
  prog: 0..100 | null, progAt: 'YYYY-MM-DD'    // avance y día en que subió
}
```

El orden dentro de la columna es el orden del arreglo.

## Tablas propuestas

| Tabla | Qué guarda | Equivale en el prototipo a |
| --- | --- | --- |
| `workspaces` | El equipo. Zona horaria y hora de cierre por defecto. `email_domain`: el dominio de correo que entra a ese equipo. Hay uno solo: intra / intralabs.ai (decisión 70). | — |
| `users` | Personas. Nombre, correo, zona horaria, vista preferida. Su `id` es el de la cuenta en Supabase Auth desde que la persona entra por primera vez con Google (trigger, decisión 69). Las seis del equipo se dieron de alta antes, por migración, con un id provisional que el trigger reemplaza al entrar; el cambio llega a todas sus filas (decisión 74). | `PEOPLE`, `state.view` |
| `tags` | Etiquetas por equipo. **Sin uso desde el paquete 1** (se quedan en la base). | `TAGS` |
| `labels` | Mis etiquetas: `owner_id`, nombre (1 a 24, sin repetir por persona), color, icono. | `labels[persona]` |
| `recurrences` | Mis reglas de repetición: lo que copian de la ficha (título, notas, etiqueta), cuándo tocan (`every`, `n`, `biz`, `days`, `mk`, `dom`, `nth`, `dow`, `anchor_on`) y el último día revisado (`last_on`). | `rec[persona]` |
| `task_recurrences` | De qué regla mía es cada ficha: (`task_id`, `user_id`) → `recurrence_id`. No viaja al enviar. | `recId` |
| `task_labels` | La etiqueta que cada persona le puso a una ficha: (`task_id`, `user_id`) → `label_id`. No viaja al enviar. | `tags = {persona: labelId}` |
| `tasks` | Las fichas. | `task` |
| `task_log` | Historial de estatus y de avance. | `task.log` |
| `comments` | Mensajes y líneas de toque. | `task.comments` |
| `comment_reads` | Hasta dónde leyó cada persona en cada ficha. | `task.seen` |
| `nudges` | Toques. Único por ficha, remitente y día. | `task.nudge` |
| `day_plans` | Un plan por persona por día; resumen al cerrar. | `plan`, `history`, `prompted` |
| `day_plan_items` | Las fichas de cada plan y qué pasó con cada una. | `plan.ids`, `carry` |
| `activity_days` | Días en que la persona terminó o avanzó algo. Alimenta la racha. | `doneAt` + `adv` |
| `task_events` | Bitácora de todo lo que le pasa a una ficha. | — (nuevo) |
| `notifications` | Avisos de la campana. | calculado al vuelo |
| `sent_views` | Última columna que el remitente vio de cada enviado. | `sentSeen` |

## Campos de `tasks`, uno por uno

| Campo | Tipo | Notas |
| --- | --- | --- |
| `id` | uuid | |
| `workspace_id` | uuid | |
| `owner_id` | uuid | **En el tablero de quién vive.** Cambia al enviarla. |
| `col` | enum | `inbox`, `todo`, `doing`, `review`, `done` |
| `position` | numérico | Orden dentro de la columna. Usa posiciones fraccionarias para insertar sin renumerar. |
| `title` | texto | Obligatorio. |
| `notes` | texto | |
| `tag_id` | uuid, nulo | |
| `priority` | enum | **Sin uso desde el paquete 1** (punto 15); igual `tag_id`. Se quedan en la base. |
| `due_on` | fecha, nulo | Vencimiento. |
| `prev_col` | enum, nulo | De dónde venía al marcarse hecha. |
| `done_at` | instante, nulo | |
| `done_on` | fecha, nulo | Fecha local de quien la terminó. Para racha y "hechas hoy". |
| `since_on` | fecha | Fecha local en que entró a la columna actual. |
| `sent_by` | uuid, nulo | Remitente. Nulo si es propia. |
| `sent_at` | instante, nulo | |
| `is_new` | booleano | Llegó a Recibidos y no se ha abierto ni movido. |
| `status_text` | texto | Último estatus. |
| `status_at` | instante, nulo | |
| `progress` | 0–100, nulo | Múltiplos de 5. Nulo = sin avance. |
| `progress_on` | fecha, nulo | Último día local en que **subió**. |
| `progress_from`, `progress_from_on` | entero y fecha, nulos | Paquete 1, punto 9: dónde estaba el avance antes del primer cambio de ese día, y qué día. Los pone `cambiar_avance`. |
| `needs_ok` | booleano | Paquete 1, punto 7: el remitente pidió su visto bueno al enviar. Solo lo ponen `enviar_ficha` y `retirar_ficha`. |
| `ok_at` | instante, nulo | Cuándo dio el visto bueno (`dar_visto_bueno`). |
| `created_by`, `created_at`, `updated_at` | | |

## Valores que se calculan, no se guardan

| Valor | Cómo |
| --- | --- |
| No leídos de una ficha para una persona | Mensajes de otros (tipo `message`) posteriores a su `comment_reads.last_read_at`. |
| Toque activo ("Urge") | Toque de la ficha con `cleared_at` nulo. |
| Toque sin ver | Toque con `seen_at` nulo. |
| ¿Ya dio toque hoy? | Existe toque con `local_day` = hoy del remitente. |
| Avanzó hoy | `progress_on` = hoy local. |
| Progreso del plan | Fichas del plan en Hecho, más las que avanzaron hoy. |
| Fuera del plan | Terminadas hoy que no están en el plan. |
| Racha | Días hábiles consecutivos en `activity_days` (regla en `02`, sección 11). |
| Candidatos del plan | Puntaje de la sección 8 de `02`. |
| ¿Se muestra "Cerrar mi día"? | Hay plan de hoy sin cerrar y la hora local ≥ hora de cierre. |

## Operaciones (la API que hace falta)

Cada una es una transacción. La columna "Efectos" es lo que debe pasar además del cambio obvio.

| Operación | Quién | Efectos |
| --- | --- | --- |
| `createTask(col, title, …)` | dueño | Posición arriba de la columna. `since_on` = hoy. No se puede crear en `inbox`. |
| `updateTask(id, campos)` | dueño | Título, notas, fecha. Mi etiqueta va aparte, en `task_labels`. |
| `moveTask(id, col, antesDe)` | dueño | Reglas de la sección 1. Si cambia de columna: `since_on`, `is_new` = falso, limpia el toque. A `done`: `prev_col`, `done_at`, `done_on`, registra actividad del día. Si tiene remitente: aviso `status` o `done`. No se puede mover a `inbox`. |
| `toggleDone(id)` | dueño | Atajo de lo anterior. |
| `deleteTask(id)` | dueño | |
| `sendTask(id, paraQuién)` | dueño de una ficha propia | `owner_id` = destinatario, `col` = `inbox` arriba, `sent_by`, `sent_at`, `is_new` = verdadero. La saca del plan del remitente. Aviso `new`. |
| `dar_visto_bueno(id)` | remitente; pidió visto bueno, ficha en Hecho, sin responder | `ok_at` = ahora; su aviso `done` queda visto; línea «Eyder dio el visto bueno» en `task_log`. |
| `regresar_ficha(id)` | igual | La ficha vuelve arriba de `doing` del dueño, sin `done_at`; comentario «Te lo regreso: todavía le falta.» (que le avisa al dueño). El remitente no recibe aviso. |
| `eliminar_enviada(id)` | remitente | Borra la ficha del tablero del dueño, en cualquier columna, con lo que cuelga de ella. |
| `retractTask(id)` | remitente | Solo si sigue en `inbox`. Regresa a `todo` del remitente, sin remitente. Borra el aviso `new`. |
| `setStatus(id, texto)` | dueño | No vacío. Agrega a `task_log`. En la base: `public.cambiar_estatus` (decisión 83). |
| `setProgress(id, 0–100 o nulo)` | dueño | Múltiplo de 5. Agrega a `task_log`. Si sube: `progress_on` = hoy y actividad del día (poner la barra en 0% no es subir, decisión 82). Si llega a 100: mueve a `done` (lo hace el tablero con `moveTask`, para que tenga Deshacer). En la base: `public.cambiar_avance`. |
| `addComment(id, texto)` | remitente o dueño | Solo en fichas enviadas. Aviso `comment` o `reply` al otro. |
| `markRead(id)` | cualquiera de los dos | Actualiza `comment_reads`. |
| `nudge(id)` | remitente | No en `done`. Uno por día local. Crea el toque, una línea tipo `nudge` en la conversación y el aviso `nudge`. |
| `seeNudge(id)` | dueño | Al abrir la ficha: `seen_at`. |
| `openTask(id)` | dueño | `is_new` = falso, `seeNudge`, `markRead`. |
| `startDay(ids)` | usuario | Una vez al día. Crea el plan; mueve a `doing` lo elegido de `inbox`/`todo`; regresa a `todo` lo no elegido de `doing`. |
| `dismissPlanPrompt()` | usuario | Marca que hoy ya se le mostró. |
| `closeDay(decisiones)` | usuario | Solo con plan abierto y hora ≥ cierre. Guarda el resumen y marca cada ficha pendiente como `carry` o `later`. |
| `markAllNotificationsRead()` | usuario | |
| `openSent()` | remitente | Actualiza `sent_views`; da por vistos los avisos `status` y `done`. |
| `setView(full/compact)` | usuario | |

## Permisos

- Una persona solo lee y modifica las fichas de **su** tablero (`owner_id` = ella).
- El remitente puede **leer** de una ficha enviada: título, columna, `since_on`, `done_on`, estatus, avance y conversación. No puede moverla ni editarla.
- El remitente puede: comentar, dar toque, y retirar mientras esté en `inbox`.
- Nadie ve el tablero completo de otra persona.

### Cómo quedó en la base (Fase 1, decisión 71)

Políticas RLS en `supabase/migrations/20261202002055_cuentas_y_permisos.sql`, probadas en `supabase/pruebas/permisos.test.ts`. Todas son para el rol `authenticated`; sin sesión (`anon`) o con una cuenta que no es del equipo no se ve nada.

| Tabla | Lee | Escribe directo |
| --- | --- | --- |
| `recurrences`, `task_recurrences` | solo lo mío; la liga, además, a una ficha mía o enviada por mí (`*_repetir.sql`). `crear_repetida(regla, ficha, texto)` crea la ficha de hoy en una sola transacción. | lo mismo |
| `labels`, `task_labels` | solo lo mío; en `task_labels`, además, la ficha tiene que ser mía o enviada por mí (`*_mi_etiqueta.sql`) | lo mismo |
| `workspaces`, `tags` | lo de mi equipo (las cinco etiquetas vienen en la migración, decisión 75) | — |
| `users` | a mi equipo (para «Para» y los nombres) | solo mi `view` |
| `tasks` | **solo las de mi tablero** | crear, editar y borrar las mías; nunca `owner_id`, `sent_by`, `sent_at`, `created_by` ni `workspace_id` |
| `task_log` | de mis fichas | agregar a mis fichas |
| `comments` | conversación de una ficha enviada, si soy dueño o remitente | — |
| `comment_reads` | las mías | las mías, en conversaciones donde estoy |
| `nudges` | los que di y los que me dieron | — |
| `day_plans`, `day_plan_items`, `activity_days` | los míos | `activity_days`: solo mi día de hoy (Fase 3, decisión 83) |
| `task_events` | de mis fichas o hechos por mí | — |
| `notifications` | las mías | solo `read_at` |
| `sent_views` | las mías | las mías, de lo que envié |

- **El remitente no lee la fila de `tasks`** de lo que envió. Lo lee con `select * from enviados()` (desde el paquete 1 también trae `needs_ok`, `ok_at`, `progress_from` y `progress_from_on`), que regresa solo id, `owner_id` (para quién), título, columna, `since_on`, `done_on`, `sent_at`, estatus y avance. La conversación la lee de `comments`. Así no ve notas, etiqueta, prioridad, vencimiento ni historial del otro.
- **Lo que toca a otra persona** (enviar, retirar, comentar, dar un toque, empezar y cerrar el día) no se abre como escritura directa: será una función de servidor (security definer) en su fase, que hace todo en una transacción y crea los avisos.
- Los ayudantes de las políticas viven en el esquema `privado`, que la API no expone.
- **Estatus y avance (Fase 3)** se escriben con `public.cambiar_estatus(tarea, texto)` y `public.cambiar_avance(tarea, avance)` (`supabase/migrations/20261202011359_estatus_y_avance.sql`). Son `security invoker`: corren con la sesión de quien llama y la RLS decide. Pruebas en `supabase/pruebas/estatus-y-avance.test.ts`.

### Datos de ejemplo

La base real no lleva datos de ejemplo. El ejemplo del prototipo está traducido a estas tablas en `supabase/pruebas/datos-de-ejemplo.ts` y solo se carga en memoria (PGlite) para las pruebas.

### Configuración y archivo (paquete 1, bloque 5)

- `users.role` (≤ 40), `users.status` (≤ 60), `users.photo` (data URL JPEG, ≤ 120 000 letras; nula = iniciales) y `users.archive_days` (0, 3, 7, 14, 30; por defecto 7). Cada quien edita solo las suyas.
- `tasks.archived_at`: nulo = a la vista. Solo puede tener valor en Hecho (`tasks_archivo_solo_hecho`); un trigger lo limpia si la ficha sale de Hecho.
- `archivar_hechas(p_todo, p_ids)`: sin argumentos archiva lo mío que cumple mis días; con `p_todo`, todo lo hecho menos lo de hoy; con `p_ids`, esas fichas. `desarchivar(p_ids)` las regresa. Las dos solo tocan fichas mías y regresan los ids.
- `labels.icon`: '' o uno de `coin, user, mega, gear, star, bolt, heart, flag`.
- `enviados()` regresa además `label_id` (mi etiqueta en lo que envié). Desde la decisión 153 regresa también `notes` y `due_on`, para enseñar el detalle en la fila abierta.

### Cierre del día y cuenta (paquete 1, bloque 6)

- `cerrar_dia` cuenta también lo del plan que hoy pasó a En revisión (`col = 'review'` y `since_on = hoy`); en `day_plan_items.outcome` queda como `progressed`.
- `adelantar_dia(p_fichas)`: con el día empezado y sin cerrar, vuelve a armar el plan con las mismas reglas de `empezar_dia`; lo que ya no está en Recibidos, Por hacer ni Hoy se queda en el plan.
- Los cortes de ritmo ya avisados no se guardan en la base: van en el equipo (`localStorage`, `mi-dia:cortes:<usuario>`).

### Notas de voz (6 dic, decisión 178)

`voice_notes` (`comment_id` → `comments`, `seconds`, `mime`, `audio`): el audio de un comentario que es nota de voz. Se lee la duración con la RLS de la conversación; el audio no se lee de la tabla. `mandar_nota_de_voz(tarea, audio en base64, mime, segundos)` crea el comentario «Nota de voz» y guarda el audio; `nota_de_voz(comentario)` lo entrega en base64. Las dos revisan que quien llama esté en la conversación. Se borra en cascada con el comentario y con la ficha.

## Tiempo real

Hace falta que le llegue al usuario conectado, sin recargar: fichas nuevas en Recibidos, cambios en sus enviados, mensajes, toques y avisos. El mecanismo depende del stack (ver pendientes abiertos).

## Zona horaria: dónde importa

Cada campo `*_on` y `local_day` es una fecha **en la zona del usuario que hizo la acción**. Calcúlala en el servidor con la zona del usuario; no confíes en la fecha que mande el navegador.

- En la base: `public.hoy()` (el día de quien consulta: su zona, si no la del equipo) y `public.dia_local(zona, instante)`. `since_on` y los `local_day` la toman por defecto. `public.zona_horaria()` dice qué zona aplica.
- En la app: `src/lib/tiempo/tiempo.ts` (`hoy`, `diaLocal`, `esDiaHabil`, `esDeNoche`, `saludo`, `haceCuanto`, `vencimiento`).
- Las dos pasan los mismos casos (`src/lib/tiempo/casos.ts`). Decisión 72.

## Un chat por persona (27 dic 2026, `*_chat_por_persona.sql`)

- `comments`: `task_id` ya puede ser nulo (mensaje suelto) y entonces `to_user` dice a quién va; `reply_to`, a qué mensaje responde; `returned`, que con ese mensaje se regresó la ficha.
- `chat_reads`: hasta dónde leí lo suelto de cada persona. Lo de las fichas sigue en `comment_reads`.
- `message_stars`: mis mensajes destacados.
- Funciones: `mi_chat()` (todo lo que he platicado, con lo que pasó en cada ficha), `escribirle`, `leer_chat`, `nota_de_voz` y `editar_enviada`.
- **Estado y globos (29 dic 2026)**: `users.status_days` (0 = siempre, 1, 3 o 7) y `users.status_on` se escriben solo con `public.poner_estado(texto, dias)`, que pone la fecha con `public.hoy()`. El estado vencido no se borra: la app deja de enseñarlo (`estadoVigente`). `users.bubbles` guarda mis globos («azul-85 gris-50»; vacío = los de siempre). `*_estado_y_globos.sql`.

## Grupos y ocupado (31 dic 2026, `*_grupos.sql`)

- `groups`, `group_members` (`joined_at`, de donde salen los 30 días de historial, y `last_read_at`) y `group_events` (lo que pasó y no es mensaje: `what`). Se leen con RLS; se escriben solo con `crear_grupo`, `nombrar_grupo`, `poner_foto_de_grupo`, `agregar_al_grupo` y `salir_del_grupo`.
- `comments.group_id` (un mensaje es de una ficha, de una persona o de un grupo) y `comments.mentions` (a quién etiqueta). Se escribe con `escribir_en_grupo` y se lee con `mis_grupos_chat()`, `leer_grupo` y `mis_vistos()`.
- `chat_prefs`: lo que fijé, lo que silencié y hasta cuándo no me molestan. Solo lo veo yo.
- `busy_times`: mis ratos ocupados de hoy. Nadie los lee directo; `ocupados()` dice quién lo está ahora y hasta cuándo. `poner_ocupado` los sustituye.
- `users.avatar`: un número por parte, separados por guiones (`monito.ts`); los de seis números siguen valiendo.

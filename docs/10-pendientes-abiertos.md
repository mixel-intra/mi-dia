# 10 · Pendientes abiertos y supuestos

Lo que **no** está decidido. Claude Code: si tu tarea toca algo de esta lista, no lo supongas; pregunta.

## A. Decide Mixel

A1–A6 (stack, cuentas, tiempo real, aparte o módulo, web o móvil, orden de las fichas) se decidieron el 30 nov 2026: ver `09-decisiones.md`, decisiones 52 a 62.

| # | Pregunta | Por qué importa | Nota |
| --- | --- | --- | --- |
| ~~A7~~ | ~~Correo de los enlaces de acceso: ¿con qué servicio se mandan (SMTP propio)?~~ | Resuelto el 1 dic: se entra con Google y no se mandan enlaces por correo (decisión 66). | — |
| A8 | ¿Cuándo se crea la base de pruebas, separada de la real? | Hoy hay una sola base y `pnpm dev` también la usa. Mientras tanto, los datos de ejemplo solo viven en las pruebas en memoria (decisión 73). | Antes de la Fase 8. |

## B. Decide Eyder (producto)

| # | Pregunta | Lo que hay hoy en el prototipo |
| --- | --- | --- |
| B1 | **Nombre.** | Título "Mi día". Propuestas: "Relevo" si es producto aparte; "Hoy" si es módulo. Sin validar en IMPI ni dominios. |
| B2 | ¿La hora de cierre (17:00) es fija para todos o configurable? | Fija. |
| B3 | Si alguien cumple todo su plan antes de las 17:00, ¿puede cerrar antes? | No. |
| B4 | ¿Cómo evitar que se olvide cerrar el día? | Nada. Idea barata: que el botón pulse después de cierta hora. |
| B5 | ¿Días festivos rompen la racha? | Sí la rompen; solo se saltan sábado y domingo. |
| B6 | ¿Se puede reenviar a un tercero un pendiente recibido? | No. |
| B7 | ¿Avisar al remitente cuando suben el avance? | No. |
| B8 | ¿Se puede dejar un estatus en blanco? | No, solo reemplazar. |
| ~~B9~~ | ~~¿Quién crea y edita las etiquetas?~~ | Resuelto el 1 dic: las cinco fijas del prototipo, en la migración de la Fase 1; cambiarlas es una migración nueva (decisión 75). |
| B10 | Las fichas en Hecho, ¿se archivan con el tiempo? | Se quedan para siempre. |
| B11 | ¿Qué pasa con las fichas y los envíos de alguien que sale del equipo? | Sin definir. |
| B12 | ¿Hay un administrador que vea todo? | No. Principio actual: nadie ve el tablero de otro. |
| B13 | ¿Queda una sola entrada a Enviados? | Hay dos: el botón del encabezado y el anillo. |
| B14 | `06` y el prototipo no coinciden en: color del anillo Hoy (06: azul; prototipo: verde), brillo continuo de la racha de 5 (07: nada parpadea), puntitos de la racha en el teléfono (06: sí; prototipo: no), punto de etiqueta (9 vs 7 px), radio de campo (16 vs 14 px), anillo (50 vs 52 px) y reloj (96×54 vs 100×56). ¿Se corrige `06` o la app? | Hoy la app es igual al prototipo (decisión 111). |
| B17 | **Clientes (6 dic, tarde).** Catálogo que solo crea el administrador (Eyder) y que todos ven; opcional en la ficha. ¿Dónde va y quién administra? | Sin construir. Propuesta de Claude: campo «Cliente» en «Más detalles», junto a «Mi etiqueta» (no sale mientras el catálogo esté vacío); en la tarjeta, el nombre en gris junto a la fecha; viaja con la ficha al enviarla; el administrador lleva la lista en Configuración › Clientes (solo él ve esa sección); se filtra donde ya se filtra por etiqueta. Administrador: una marca en `users`, puesta por migración. |

## C. Supuestos que hizo Claude y nadie ha confirmado

Están implementados en el prototipo; revísalos.

| # | Supuesto |
| --- | --- |
| C1 | La marca "Urge" se apaga cuando la ficha cambia de columna (incluido cuando entra a Hoy al planear). |
| C2 | Lo que estaba en En revisión y se elige en el plan se queda en En revisión, solo marcado "Hoy". |
| C3 | En modo concentración también se ocultan los filtros. |
| C4 | El modo concentración no se recuerda al recargar. |
| C5 | El avance solo lo mueve quien tiene la ficha; el remitente solo lo ve. |
| C6 | Llegar a 100% manda la ficha a Hecho. |
| C7 | Bajar el avance no cuenta como haber trabajado hoy. |
| C8 | El número objetivo del plan es 3, se ajusta con lo que cerraste ayer, y nunca pasa de 5. |
| C9 | Los puntajes de las sugerencias (100, 90, 80…) y sus umbrales (4 días atorado, 7 días sin moverse). |
| C10 | "Sigue sin acomodar" a partir de 2 días en Recibidos. |
| C11 | El día va de 6:00 a 19:00 para el reloj, el cielo y la paleta nocturna. |
| C12 | Los textos de los consejos al cerrar el día. |
| C13 | Los filtros y la búsqueda no se guardan entre sesiones. |
| C14 | Textos que no estaban en `03`: si la base rechaza un cambio, el aviso dice «No se pudo guardar. Revisa tu conexión.» y el tablero se recarga desde la base; si el tablero no carga, «No se pudo cargar tu tablero.» con «Intentar de nuevo». Sin red (Fase 8): «Sin conexión. Lo que cambies se guarda en cuanto vuelva.» arriba, y al volver «Volvió la conexión. Ya se guardó lo pendiente.». |
| C15 | El campo «Etiqueta» las ordena alfabéticamente, porque `tags` no guarda un orden. El prototipo usaba Ventas, Marketing, Producto, Finanzas, Operación. |
| C-P1 | (4 dic, paquete 1) La lectura `task_labels(label_id)` y la migración `mi_etiqueta` solo se probaron en el Postgres en memoria, no contra Supabase real. | Comprobar en `/` al publicar: poner, cambiar y quitar una etiqueta. |
| C-P2 | (4 dic, paquete 1) El icono de la etiqueta (`labels.icon`) existe en la base pero no se pinta: llega con Configuración → Etiquetas (bloque 5). | Punto de color por ahora. |
| C-P3 | (4 dic, Repetir) En «Personalizado» por día, el renglón «Solo de lunes a viernes» sale roto en el prototipo (el interruptor se estira a todo el ancho). Aquí quedó el interruptor a la izquierda y el texto a la derecha, en el orden del prototipo. | ¿Así, o texto a la izquierda e interruptor a la derecha como «Pedir mi visto bueno»? |
| C-P4 | (4 dic, Repetir) Si se borra la ficha de una regla, la regla sigue y crea la siguiente cuando toque (como el prototipo). Hasta que exista la lista en Configuración, solo se quita desde esa siguiente ficha. | ¿Borrar la ficha debería preguntar si también deja de repetirse? |
| C-P5 | (4 dic, Repetir) `crear_repetida` y las lecturas nuevas solo se probaron en el Postgres en memoria, no contra Supabase real. | Comprobar en `/` al publicar. |
| C-P6 | (4 dic, visto bueno) El comentario de «Regresarlo»: el documento dice «Te lo regreso: todavía le falta.» y el prototipo agrega «Revisa mis comentarios.». | Quedó el del documento. Decide Eyder. |
| C-P8 | (4 dic, avance) Desde la hoja, el avance sigue sin «Deshacer» y deshacer el 100% regresa la ficha con 100%; desde la tarjeta ya regresa con el porcentaje anterior. | ¿Se iguala la hoja a la tarjeta? Decide Eyder. |
| C-P9 | (4 dic, bloque 3) La migración `enviados_y_tarjetas` (funciones nuevas, `enviados()` y `mis_avisos()` con columnas nuevas, el aviso que se queda) solo se probó en el Postgres en memoria. Lo que ve la otra persona en vivo (la ficha que regresa o desaparece de su tablero) no se pudo probar con dos cuentas. | Comprobar con dos cuentas al publicar. |
| C-P11 | (4 dic, avisos) Un aviso que nunca viste y que fue reemplazado por otro más nuevo del mismo pendiente (dos comentarios seguidos, dos cambios de columna) no queda en «Ya leídas»; en el prototipo sí. También se van del historial los avisos de una ficha retirada o eliminada. | ¿Se guardan también? Decide Eyder. |
| C-P12 | (4 dic, avisos) Los avisos normales nuevos van del más reciente al más viejo (regla de `04` desde la Fase 5); el prototipo los pinta en el orden del tablero. | Se deja como está salvo que Eyder diga otra cosa. |
| C-P13 | (4 dic, bloque 4) La migración `avisos_con_historial` (`mis_avisos()` con `leido`, el tope de 40) solo se probó en el Postgres en memoria. En la base real, los avisos que ya estaban vistos van a aparecer bajo «Ya leídas» al publicar. | Comprobar al publicar. |
| C-P10 | (4 dic, visto bueno) El conector de Claude todavía no pide ni da visto bueno, ni elimina enviadas (las operaciones ya están en el núcleo). | Agregar herramientas si se quiere. |
| C-P15 | (4 dic, archivo) Al regresar una ficha del archivo conserva su lugar en Hecho; el prototipo la pone hasta arriba. | Se deja así salvo que Eyder diga otra cosa. |
| C-P16 | (4 dic, bloque 5) La migración `configuracion_y_archivo` (perfil, archivo, iconos, `enviados()` con `label_id`) solo se probó en el Postgres en memoria. Subir una foto real desde el teléfono no se pudo probar. | Comprobar al publicar. |
| C-P17 | (4 dic, archivo) El buscador carga a lo mucho las 300 fichas archivadas más recientes. | Suficiente por ahora; si el archivo crece, buscar en la base. |
| C-P18 | (4 dic, cierre) La racha no cambia: pasar algo a En revisión cuenta para el plan del día, pero no registra «día con actividad» para la racha (solo terminar o avanzar). | ¿Debe contar también para la racha? Decide Eyder. |
| C-P19 | (4 dic, cierre) Los consejos de «Para mañana» y los avisos de «Empezar mi día» siguen con sus textos de antes; el punto 14 solo cambia el veredicto. | Se deja así. |
| C-P20 | (4 dic, bloque 6) La migración `cierre_y_cuenta` solo se probó en el Postgres en memoria. Los cortes de las 12:00 y las 15:00 se probaron con reloj simulado, no esperando la hora real. | Comprobar al publicar. |
| C-P21 | (4 dic) La racha contaba días con actividad y Eyder esperaba que se rompiera al no cumplir. | **Resuelto (decisión 149):** por ahora cuenta los días cerrados. Falta decidir cuándo pasa a «solo si cumpliste tu plan». |

## D. Lo que el prototipo no resuelve

- **Varias personas a la vez.** Todo vive en un navegador. No hay conflictos, ni sincronización, ni dos personas moviendo lo mismo.
- **"Deshacer" con servidor.** El prototipo restaura una copia completa del estado. Con base de datos hay que definir qué se deshace y cómo (por ejemplo, la operación inversa durante 5 segundos).
- **Sin conexión.** Desde la Fase 8: lo que cambies sin red espera en orden y se guarda solo al volver; arriba sale «Sin conexión…» y, si intentas cerrar la página con algo sin guardar, el navegador pregunta (decisión 107). Lo que otro hizo mientras tanto se vuelve a leer al regresar la red. Falta probarlo en un teléfono real con la red cortada de verdad.
- **Volumen.** Nunca se probó con cientos de fichas. La columna Hecho crece sin límite.
- **Arrastre con el dedo.** Solo se probó en emulación, nunca en un teléfono real.
- **Rendimiento del vidrio.** Medido en la Fase 8 con emulación de teléfono (390 px, CPU 4× más lenta): con y sin desenfoque da lo mismo (56 y 57 cuadros por segundo al pasar de columna en columna). La emulación no reproduce la tarjeta gráfica de un teléfono, que es donde cuesta el desenfoque: falta medirlo en un Android de gama media real (decisión 109).
- **Suavidad de las animaciones.** Se comprobó que se disparan, no cómo se sienten en un equipo real.
- **Cambio de zona horaria.** Qué pasa con el plan y la racha si alguien viaja.
- **Seguridad y privacidad.** Nada definido más allá de "cada quien ve lo suyo".
- **Idiomas.** Solo español de México.

- **¿Un chat por persona en lugar de uno por ficha? (26 dic, prototipo).** Diagnóstico: los mensajes quedan partidos en muchos hilos de 2 o 3, una conversación contestada y despachada ya no se encuentra, el estatus lleva preguntas que no avisan, y no se puede escribir sin ficha. Prototipo en `/prueba` (a mano ya sale; `?chat=ficha` enseña lo de hoy): al abrir a alguien, arriba van las tareas entre los dos como carpetas, cada una con su plática y su visto bueno, y abajo lo suelto (idea de Eyder, 27 dic; antes se probaron títulos entre mensajes, la cita en cada globo y tarjetas por tema, y ninguna se entendió); el estatus llega como mensaje; y un solo número (sin leer; el estatus escrito cuenta). Sin turnos ni palomita; «Te toca» de Enviados queda solo para vistos buenos. Vive en `ChatPorPersona.tsx`, `chat.css` y `src/lib/tablero/chats.ts`; no toca la base ni `/`. Falta que Eyder decida; si va, hay que guardar mensajes sin ficha y lo leído de lo suelto (migración con RLS), y decidir si el panel de Enviados sigue haciendo falta. «Sin acomodar», en Enviados, también es jerga: falta cambiarlo.
- **¿Cuánto se quita del tablero? (26 dic, prototipo).** Eyder: «entro y me estreso». En `/prueba` (`?antes` enseña lo publicado) se van los anillos (Hoy, Racha y Enviados), el reloj del pie cuando no hay nada que hacer en él, el botón de vista (pasa a Configuración; sigue la E), los filtros sueltos (entran por la barra de buscar), el marco de las columnas con su ajuste de fondo, el punto de color de las columnas, la marca de la etiqueta y el calendario de la ficha, y el «+» de columna hasta acercarse. Arriba quedan buscar, campana y mi foto; chat y «+» van abajo a la derecha; Enviados se abre desde el chat. Concentración queda solo con la C. Falta que Eyder decida, y si se queda, qué pasa con la racha y «Empezar mi día». Después, lo mismo en Enviados y en la ficha.
- **«Te toca» de Enviados (9 dic).** Los mensajes ya salieron de la campana (decisión 197). Enviados conserva su grupo «Te toca» con su regla vieja (mensajes sin leer, no «último mensaje»): falta decidir si se quita ahora que el panel lo cubre.

- **Notas de voz en un iPhone real.** Grabar y oír solo se probó en Chrome con un micrófono de mentira. Safari graba en otro formato (mp4) y a veces pide un segundo toque para reproducir.

## E. Estratégico (no bloquea, pero conviene tenerlo presente)

- Un gestor de tareas suelto compite contra herramientas con plan gratuito. La ruta distinta es que sea parte de la plataforma intra: lo que el agente no cierra se le pasa a una persona, y el director lo sigue.
- El ritual de planear y cerrar el día ya lo ofrece Sunsama. Lo que no se encontró junto en otro lado es ritual + delegación con seguimiento + esta sencillez. Es una hipótesis, no un estudio de mercado.

# 09 · Bitácora de decisiones

Qué se decidió durante el diseño y por qué. Sirve para no volver a discutir lo ya resuelto y para no "arreglar" cosas que son así a propósito.

Decide: **E** = Eyder lo pidió · **M** = lo pidió Mixel · **C** = lo propuso Claude y Eyder lo aceptó o no lo objetó (estos son los más revisables).

## Apariencia

| # | Decisión | Por qué | Decide |
| --- | --- | --- | --- |
| 1 | Vidrio esmerilado sobrio, estilo Apple. | Petición original: estético, minimalista, sencillo. | E |
| 2 | **El color solo como señal. Nada de arcoíris.** | Una primera versión con aurora de colores se rechazó de plano. | E |
| 3 | La apariencia del vidrio quedó aprobada: no tocarla. | "Eso ya quedó muy bien. Eso no lo toques." | E |
| 4 | Sin emojis. Iconos de línea. | Petición explícita. | E |
| 5 | Pocos botones; nada innecesario. | Petición explícita y repetida. | E |
| 6 | La columna derecha (anillos) es vertical y de vidrio, no negra; el tablero se desplaza sin pasar por debajo. | La versión negra contrastaba demasiado; una versión arriba se probó y se prefirió a la derecha. | E |
| 7 | La sombra de las columnas cae solo hacia abajo. | Derramada a los lados, se encimaba entre columnas y se veía una franja gris. | E (reportó) / C |
| 8 | El cielo cambia por hora, con degradado difuminado en OKLab. | Pidió un fondo vivo, bien hecho, "no gradientes a lo pendejo". | E |
| 9 | De día el cielo es una franja pálida arriba; el atardecer sí luce. | A Mixel le cansaba la vista; Eyder quiso conservar el atardecer. Se bajó dos veces la intensidad del azul de la mañana. | M + E |
| 10 | Cielo vivo apenas perceptible: nubes, pájaro, estrellas, estrella fugaz. | "Que apenas se vea que está vivo", sin distraer. | E |
| 11 | El reloj es un medio círculo con sol que cambia de color y luna de noche. | Idea de Eyder (ver el día avanzar); diseño propio. | E |
| 12 | El reloj va abajo, sin pastilla, centrado. | Arriba se sentía amontonado; la pastilla sobraba. | E |
| 13 | Animaciones solo donde explican o responden; la luz de la barra de avance, lenta. | "Detallitos que lo hacen ver más caro"; la primera velocidad se sintió rápida. | E |

## Tablero y fichas

| # | Decisión | Por qué | Decide |
| --- | --- | --- | --- |
| 14 | Cinco columnas fijas: Recibidos, Por hacer, Hoy, En revisión, Hecho. | Nombres cortos. | E |
| 15 | "En curso" se renombró a **"Hoy"**. | Así la columna es el plan del día y el modo concentración es esa columna sola. | C, aceptado |
| 16 | "En revisión" es para lo que espera a alguien de fuera. | Lo interno ya se sigue en Enviados. | E |
| 17 | No hay columna "Esta semana". | Sin ritual semanal se vuelve un segundo "Por hacer". | C, aceptado |
| 18 | El título del tablero es "Mi día". | "Pendientes" no gustaba. | E |
| 19 | Crear rápido con "+" en la columna; crear con detalle con "Nuevo". | Dos necesidades distintas, sin llenar de botones. | E |
| 20 | Ficha abierta: solo título, estatus y conversación; lo demás en "Más detalles". | "Que se vea lo más limpio posible." | E |
| 21 | "Último estatus" es texto libre con historial; el título no cambia. | Reemplaza la idea de columnas de "monitoreo". | E |
| 22 | El estatus actual se muestra aparte del campo para actualizarlo. | Editando el mismo campo no se entendía cómo cambiarlo. | E |
| 23 | Vista compacta: título y solo lo que pide actuar. | Preguntó qué quitar; criterio "¿qué me va a morder?". | C, aceptado |
| 24 | Filtros con selección múltiple que se vuelven pastillas removibles. | La primera versión de filtros estaba "muy mal hecha". | E |

## Delegar

| # | Decisión | Por qué | Decide |
| --- | --- | --- | --- |
| 25 | Los tableros son personales; nadie ve el tablero de otro. | Ver el tablero de cada quien "está de hueva". | E |
| 26 | Delegar funciona como correo: Recibidos y Enviados. | Petición explícita. | E |
| 27 | Enviados es un panel lateral derecho con animación. | Petición explícita. | E |
| 28 | Enviados se agrupa por persona, con separación clara. | "Casi no se ve la separación entre uno y otro." | E |
| 29 | Enviados abre en "Abiertos". | Petición explícita. | E |
| 30 | Las filas de Enviados no llevan barra de pasos; solo estatus y, si aplica, avance. | "Ya te sale el estatus"; la barra no agregaba. | E |
| 31 | La conversación tiene altura limitada y botón para expandir. | Se extendía hacia abajo sin fin. | E |
| 32 | El toque: rojo, hasta arriba de la campana, y deja línea en la conversación. | Petición explícita. | E |
| 33 | **Un toque por pendiente al día.** | En otras herramientas, "urgente" sin límite se abusa. Eyder lo confirmó: "que solo te deje uno al día". | C, confirmado por E |
| 34 | La marca "Urge" se apaga al mover la ficha de columna. | Moverla es atenderla. | C |
| 35 | Solo se puede retirar un envío mientras siga en Recibidos. | Después ya es del otro. | C |

## El día

| # | Decisión | Por qué | Decide |
| --- | --- | --- | --- |
| 36 | Empezar el día: una vez al día, se abre solo, con sugerencias. | Petición explícita. | E |
| 37 | Al planear se muestra primero lo que ya traes en Hoy; lo marcado es el total del día. | Antes sumaba a ciegas a lo que ya había. | E |
| 38 | Lo desmarcado de Hoy regresa a Por hacer; lo elegido brinca a Hoy. | Petición (primera parte) y propuesta aceptada (segunda). | E + C |
| 39 | Si dices "Ahora no", "Empezar mi día" se queda abajo hasta que lo hagas. | "Siempre tiene que haber un empezar mi día." | E |
| 40 | **"Cerrar mi día" aparece desde las 17:00.** | "Nadie debe cerrar su día antes." | E |
| 41 | En los diálogos del día, los botones quedan fijos y solo la lista se desplaza. | El botón se iba hasta abajo. | E |
| 42 | **"Hoy" significa "trabájalo hoy".** Subir el avance cuenta para el día y para la racha. | Un manual de identidad no se termina en un día. | E + C |
| 43 | Avance opcional con barra; 100% manda a Hecho. | Petición (barra) y propuesta (100%). | E + C |
| 44 | El anillo "Hoy" mide el plan del día, no el porcentaje total del tablero. | El total "nunca se va a llenar al 100". | E |
| 45 | Racha en días hábiles, cinco puntitos; sigue contando y se pone roja con 5 o más. Sin "semana completa". | Petición explícita. | E |
| 46 | Confeti al terminar; confeti grande al cumplir el plan. | Petición explícita. | E |
| 47 | Modo concentración: solo la columna Hoy y solo pasan los toques. Sin temporizador. | Preguntó qué sí agrega valor; se revisó cómo lo hace Sunsama. | C, aceptado |
| 48 | Nada de integraciones externas por ahora. | "No quiero hacer ese tipo de conexiones ahorita." | E |

## Notificaciones

| # | Decisión | Por qué | Decide |
| --- | --- | --- | --- |
| 49 | Una campana que avisa y lleva al lugar. | "No sabes si ya te llegó una tarea ni si alguien te contestó." | E |
| 50 | Verde cuando alguien termina algo que pediste. | Petición explícita. | E |
| 51 | No se avisa cuando alguien sube el avance. | Para no llenar la campana de ruido. | C |

## Stack e infraestructura (30 nov 2026)

| # | Decisión | Por qué | Decide |
| --- | --- | --- | --- |
| 52 | **Stack:** Next.js 16 + React 19 + TypeScript + Supabase + pnpm + Vitest; Playwright para capturas. | Es el mismo de mesa y de la plataforma intra: el equipo y Claude ya lo conocen, y volverlo módulo después sería mudarlo, no rehacerlo. | M |
| 53 | Sin Tailwind: se porta el CSS del prototipo y `design/tokens.css`. | El vidrio ya está aprobado (decisión 3); reescribirlo en otro sistema arriesga cambiarlo. | C, aceptado |
| 54 | **Producto aparte**, no módulo de la plataforma (por ahora): repo `mixel-intra/mi-dia`, Supabase propio, subdominio propio. | La plataforma es de Larry y tiene datos de clientes; dentro, cada cambio pasaría por él. | M |
| 55 | **Cuentas propias** con Supabase Auth, solo @intralabs.ai (~~enlace al correo~~: desde el 1 dic se entra con Google, decisión 66). `users.id` = id de la cuenta. | Es para el equipo de intra; no hace falta cruzarlo con los usuarios de la plataforma. | M |
| 56 | **Tiempo real** con Supabase Realtime, que respeta las mismas políticas RLS. | Sin servidor propio que mantener. | M |
| 57 | Web adaptable al teléfono; nada nativo. | El prototipo ya es web adaptable. | M |
| 58 | Orden de las fichas con posición fraccionaria (`position double precision`). | Mover una ficha no reescribe la columna. | C, aceptado |
| 59 | ~~**Despliegue en Dokploy** (VPS de intra), publica solo cada cambio a `main`.~~ Reemplazada por la 64. | Igual que mesa y sin costo por persona. Vercel gratis no publica repos privados de una organización ni commits de otro autor; Pro costaba ~20 USD/mes por persona. | M |
| 60 | **Migraciones en `supabase/migrations/`**, aplicadas por la integración de GitHub de Supabase al llegar a `main`. Una sola base por ahora; una de pruebas antes de la Fase 8. | Nadie corre SQL a mano y el historial queda en el repo. Sin usuarios reales todavía, una segunda base no se justifica. | M |
| 61 | Trabajo en ramas con PR y revisión automática; Claude fusiona cuando la persona dice «publícalo». | Dos personas con su Claude no se pisan y cada una ve qué cambió la otra. | M |
| 63 | El repo vive en la cuenta personal de Mixel (`mixel-intra`), no en `intra-org`. Eyder entra como colaborador. | Colaboradores sin costo y Eyder solo ve este repo. A cambio, GitHub gratis no impone la regla de «solo por PR»: la sigue cada Claude por `CLAUDE.md`. Se puede transferir a `intra-org` después sin perder historial. | M |
| 62 | RLS activo en todas las tablas desde la primera migración, sin políticas hasta la Fase 1. | Con la llave pública en el repo, nada queda abierto por accidente. | C |

| 64 | **(1 dic) Despliegue en Vercel, no en Dokploy.** Publica una GitHub Action con el token de Vercel de Mixel cuando la revisión pasa en `main`; la integración de Git de Vercel queda apagada (`vercel.json`). | Larry no tenía tiempo y Mixel no tiene acceso a Dokploy; montar uno propio era rentar y configurar un servidor. El plan gratis de Vercel solo publica por Git los commits del dueño: por eso publica la Action con el token de Mixel. Si Vercel bloquea los cambios de Eyder, o por la cláusula de uso no comercial del plan gratis, se pasa a Pro solo con Mixel (~20 USD/mes) sin cambiar nada más. | M |
| 65 | **(1 dic) Supabase en una cuenta nueva y gratis** (`mixel+midia@intralabs.ai`, organización «Mi dia»). | Mixel no quería usar sus organizaciones existentes. Supabase da 2 proyectos gratis por persona y los suyos ya estaban ocupados (plataforma-prod y mesa). No se encontró regla que prohíba el alias; si Supabase lo objetara o el uso crece, se pasa a Pro. | M |
| 66 | **(1 dic) Se entra solo con la cuenta de Google de intralabs.ai.** Pantalla de permiso de Google en modo **Interno** (proyecto de Google Cloud `mi-dia-516422`, organización intralabs.ai); en Supabase solo está activo Google y la entrada por correo está apagada. La app vuelve a revisar el dominio en el servidor (`src/lib/auth/dominio.ts`, en `/auth/callback` y en `src/proxy.ts`). | «La intención es que todos puedan entrar solamente con su cuenta de intralabs.ai.» Interno hace que Google ni siquiera deje entrar a otra cuenta; la revisión en el servidor cubre el caso de que alguien cambie esa opción. Sin enlaces por correo ya no hace falta SMTP (A7). | M |
| 67 | ~~**(1 dic) Mientras se construye, `/` muestra el prototipo de Eyder detrás del login.** Se copia `prototype/index.html` a `public/prototipo/` al correr `dev` y `build`; `next.config.ts` lo sirve en `/`. La página de estado pasó a `/estado`.~~ Reemplazada por la 76 (Fase 2: `/` es el tablero real). | Mixel quería la app funcionando ya; el prototipo es la versión que funciona hoy. Se quita en la Fase 2, cuando el tablero real lo reemplace. | M |
| 68 | ~~**(1 dic) La copia publicada del prototipo empieza vacía.** `scripts/copiar-prototipo.mjs` quita las tareas de ejemplo de `seed()`, usa otra llave de guardado (`mi-dia-vacio-v1`) para que no reaparezcan las ya guardadas en el navegador, y oculta «Restablecer ejemplo». `prototype/index.html` no cambia. Si el prototipo cambia y ya no encuentra esos fragmentos, el build falla.~~ Reemplazada por la 76 (Fase 2: `/` es el tablero real). | «No quiero que nadie tenga tareas.» Sigue siendo simulación: todos aparecen como Eyder, los compañeros son inventados y lo que se escribe vive solo en el navegador. La versión real (Fases 1 y 2) va en paralelo. | M |
| 69 | **(1 dic) La fila de `users` la crea (o la liga, si ya estaba dada de alta: decisión 74) un trigger en `auth.users`**, no `/auth/callback`. Nombre y correo salen de Google (`full_name`, si no `name`, si no lo que va antes de la @). La migración rellenó las cuentas que ya habían entrado. | Es atómico y no depende de por dónde entre la persona; la app no necesita permiso para insertar en `users`. Si el correo no es de un dominio con equipo, no se crea fila y esa cuenta no ve nada (otro candado además del de Google y el del servidor). | C, aceptado |
| 70 | **(1 dic) Un solo equipo: intra**, y el dominio del correo decide a qué equipo entras (`workspaces.email_domain = 'intralabs.ai'`). | Todo el equipo usa intralabs.ai; el modelo de datos no pide más de uno. No se cargaron etiquetas: quién las crea sigue abierto (B9). | M (en el pedido) |
| 71 | **(1 dic) Permisos:** cada quien solo lee y escribe las fichas de su tablero; el remitente lee lo que envió con la función `enviados()`, no con la tabla, y solo los campos de `05`. En la Fase 1 solo se abren escrituras de edición propia; lo que toca a otra persona (enviar, retirar, comentar, toque, plan y cierre) será una función de servidor en su fase. | Con RLS por fila el remitente habría visto notas, etiqueta, prioridad e historial que el otro cambiara. Consecuencia: el tiempo real de Enviados (Fase 4) irá por Broadcast o por los avisos, no por los cambios de `tasks`. | C, aceptado |
| 72 | **(1 dic) Una sola regla de «hoy» en dos capas.** En la base, `public.hoy()` (zona del usuario o del equipo) pone toda fecha que se guarda; en la app, `src/lib/tiempo`. Las dos corren los mismos casos (`casos.ts`). | Las fechas guardadas no pueden venir del navegador (`05`), pero la interfaz necesita «hoy» para pintar sin preguntarle a la base. Compartir los casos evita que las dos se separen. | C, aceptado |
| 73 | **(1 dic) La base real empieza sin datos de ejemplo.** Los del prototipo viven en `supabase/pruebas/datos-de-ejemplo.ts` y solo se cargan en memoria. No hay `supabase/seed.sql`. | Hay una sola base, la de producción, y `pnpm dev` también la usa: un ejemplo ahí lo vería el equipo como real. | M |
| 74 | **(1 dic) Las seis personas del equipo quedan dadas de alta por migración** (mixel, eyder, david, larry, lou y joss @intralabs.ai), para que se les puedan enviar pendientes antes de que entren. Mientras no entran tienen un id provisional; la primera vez que entran con Google, el trigger de la decisión 69 lo cambia por el id de su cuenta y el cambio llega a todas sus filas (`on update cascade`). Desde que entran, `users.id` = id de la cuenta (decisión 55). **Las personas se gestionan con migraciones: una migración nueva por cada alta o baja.** Una pantalla de administración iría al backlog, no está planeada. | Mixel quiere usuarios reales que reciban asignaciones. Supabase no deja crear la cuenta antes de que la persona entre, así que la fila de `users` ya no puede exigir que exista en `auth.users`. No son datos de ejemplo: son las personas del equipo. | M |
| 75 | **(1 dic) Las etiquetas del equipo son las cinco fijas del prototipo** (Ventas, Marketing, Producto, Finanzas y Operación, con sus colores) y van en la migración de la Fase 1. Cambiarlas es una migración nueva, igual que las personas. | Mixel eligió las del prototipo (B9), según lo pidió la sesión de la Fase 2 para el campo «Etiqueta». Son configuración del equipo, no datos de ejemplo. | M |
| 76 | **(1 dic) `/` es el tablero real** (Fase 2) y reemplaza al prototipo (decisiones 67 y 68). Se quitaron el rewrite de `next.config.ts`, `scripts/copiar-prototipo.mjs` y `public/prototipo/`. `prototype/index.html` sigue como referencia. | Con la Fase 1 en `main` ya hay cuentas y permisos para guardar de verdad. | C, aceptado |
| 77 | **(1 dic) El tablero guarda con acciones de servidor** (`src/lib/tablero/acciones.ts`), con la sesión de quien entra, así que pasa por la RLS de la Fase 1. La pantalla muestra el cambio al instante con las reglas puras (`src/lib/tablero/reglas.ts`). El servidor las vuelve a aplicar con su reloj y la zona del usuario (`zona_horaria()`), y lo que regresa manda. Las acciones de un navegador van en orden; si una falla, se recarga el tablero y sale «No se pudo guardar. Revisa tu conexión.». | `05` pide no confiar en la fecha del navegador. Con la misma regla en los dos lados, la ficha se mueve sin esperar a la red. Todo lo que llega del navegador se valida (`filas.ts`). | C, aceptado |
| 78 | **(1 dic) Deshacer regresa las fichas tocadas tal como estaban** (columna, posición, fechas, todo). **Eliminar se aplaza**: la ficha desaparece y el borrado se manda cuando el aviso se va (5 s), cuando sale otro aviso o al cerrar la página. | Así el tablero queda idéntico (`02`, sección 1). Borrar y volver a crear no serviría con fichas recibidas, ni con su historial o su conversación (fases 3 y 4). Si alguien cierra la página justo en esos 5 s, en el peor caso la ficha sigue ahí: no se pierde nada. | C, aceptado |
| 79 | **(1 dic) `/prueba`: el tablero con datos de ejemplo en memoria, solo en desarrollo.** En producción es 404 y el proxy no la deja pasar sin sesión. Ahí corren las pruebas de Playwright (`pnpm e2e`) y se toman las capturas (`pnpm capturas`, en `docs/capturas/fase-2/`). | Las pruebas del navegador no pueden entrar con Google, y la base real no lleva datos de ejemplo (decisión 73). | C, aceptado |
| 80 | **(1 dic) Playwright usa el Chrome de la máquina** (`channel: "chrome"`), y en GitHub Actions el que ya trae `ubuntu-latest`. El job `e2e` corre en cada PR y `publicar` también lo necesita. | No hay que descargar otro navegador. Una falla de arrastre o de deshacer no llega a producción. | C, aceptado |
| 81 | **(1 dic) Hasta la Fase 7, el cielo queda fijo a media mañana** (la fila de las 9:54 de `sky.json`). Tampoco hay menú «···» mientras no tenga nada: la vista compacta es de la Fase 3. **El estatus de la ficha llega en la Fase 3**, como dice el backlog. | Cada fase entrega solo lo suyo y no se agregan botones vacíos. Mixel eligió dejar el estatus en la Fase 3. El cielo fijo ya lo reemplazó la decisión 87. | C, aceptado; M (estatus) |
| 82 | **(1 dic) Agregar la barra de avance en 0% no cuenta como «avanzó hoy».** Cuenta solo si el porcentaje sube de verdad: de nada a 5% o más, o de un número a otro mayor (nulo vale 0). El prototipo sí contaba el 0%. | Con una barra vacía se sumaría al plan del día y a la racha sin haber trabajado nada. | M |
| 83 | **(1 dic) Estatus y avance se guardan con dos funciones de la base**, `public.cambiar_estatus` y `public.cambiar_avance` (`security invoker`, así que aplica la RLS: solo el dueño). Cada una hace en una transacción el cambio de la ficha, su línea en `task_log` y, si el avance sube, `progress_on` = `hoy()` y el día en `activity_days` (política nueva: cada quien agrega solo su día de hoy). Comparan contra lo guardado, no contra lo que mande el navegador. Mover y deshacer no tocan estas columnas. | Cambio e historial no pueden quedar a medias. La racha de la Fase 6 tendrá los días con avance desde ahora (el día en que se termina algo todavía no se registra: lo decide la Fase 6). | C, aceptado |
| 84 | **(1 dic) Estatus y avance no se deshacen**, como en el prototipo: Deshacer regresa la columna y los campos, y la ficha conserva su último estatus y su avance. Llegar a 100% la manda a Hecho con el movimiento de siempre, así que «Deshacer» la regresa a su columna con 100%. El historial se pide al abrir la ficha, no al cargar el tablero. | Lo que ya quedó en el historial no se borra; el prototipo hace lo mismo. | C, aceptado |
| 85 | **(1 dic) «Mi plan de hoy» no aparece en el filtro Fecha hasta la Fase 6**; la regla ya lo soporta (`enPlan`). **El menú «···» solo aparece en el teléfono**, con «Cambiar a vista compacta o expandida»; en escritorio repetiría el botón de vista que está a un lado. | Sin botones vacíos ni repetidos (decisión 81). | C, aceptado |
| 86 | **(1 dic) Con teclado, la barra de avance va de 5 en 5.** Con el dedo o el ratón sube de uno en uno y al soltar se acomoda (`02`, sección 7). | En el prototipo cada flecha se acomodaba al múltiplo de 5 y regresaba al mismo número: con teclado no se podía mover. | C, aceptado |
| 87 | **(1 dic) El cielo y el reloj se calculan con `design/sky.json` tal cual**, importado por `src/lib/cielo/cielo.ts`, con los minutos del día en la zona del usuario. Cielo y reloj leen un solo reloj que se revisa cada 30 s y al volver a la pestaña (`useMinutos`), así a las 19:00 cambian juntos sin recargar. | Una sola fuente para los números. Una prueba compara minuto a minuto con la tabla del prototipo. | C |
| 88 | **(1 dic) El servidor pone el cielo de la hora antes de pintar:** `/` escribe un script en línea con las cuatro variables y `data-night`, calculados en la zona del usuario. Por eso `<html>` lleva `suppressHydrationWarning`. | Sin eso, de noche se veía un instante la paleta clara hasta que cargaba el tablero. Se comprobó que no deja avisos de hidratación. | C |
| 89 | **(1 dic) Las ilustraciones de amanecer y anochecer son componentes listos para la Fase 6** (`src/components/cielo/Escenas.tsx`): se animan solas al abrirse el diálogo que las contiene. Mientras no existen los diálogos, se ven en `/prueba/escenas`, solo en desarrollo, igual que `/prueba`. | La Fase 7 entrega las escenas y la 6 los diálogos. No se agrega ninguna pantalla al producto. | C |
| 90 | **(1 dic) Confeti con `celebrar(grande, origen)`** (`src/components/cielo/confeti.ts`), port exacto del prototipo, vibración incluida. En la Fase 7 se conectan «marcar hecho» (chico, desde la palomita o desde donde cae la ficha) y «tablero limpio» (grande, con «Todo hecho. Tablero limpio.»). Plan cumplido, racha de 5 y cerrar el día los conecta la Fase 6 con `celebrar(true)`. | Son las celebraciones de 02 §12 que ya tienen de dónde salir. | C |
| 91 | **(1 dic) No se porta «Simular hora»** ni los demás «Solo para probar» del prototipo. Las pruebas y las capturas usan el reloj simulado de Playwright. Las capturas de la Fase 7 van en JPEG (48 en 4.7 MB). | La Fase 8 debe quitar esos menús de todas formas. En PNG, las capturas habrían pesado unas cuatro veces más. | C |
| 92 | **(1 dic) Enviar, retirar y dar un toque son funciones de la base** (`enviar_ficha`, `retirar_ficha`, `dar_toque`; migración `20261202013353_delegar.sql`). Son `security definer` porque cambian dueño y remitente, que nadie edita directo; cada una revisa quién llama con `auth.uid()`. Escribir en la conversación, marcar lo leído y ver un toque van con políticas RLS. Un trigger apaga «Urge» cuando la ficha cambia de columna. | Lo que toca a dos personas va en una sola transacción y no se puede hacer a medias desde el navegador. El segundo toque del día lo rechaza la base (`02`, sección 5). | C (Mixel autorizó avanzar sin él) |
| 93 | **(1 dic) Tiempo real con Supabase Realtime en `tasks`, `comments` y `nudges`.** Lo que llega a mi Recibidos, los mensajes y los toques entran sin recargar. Lo que el otro hace con una ficha que le mandé no me llega así, porque no puedo leer su fila. El panel de Enviados lo vuelve a leer al abrirse, cada 15 s mientras está abierto y con cada mensaje o toque. | Realtime respeta la RLS (decisión 71). Abrir `tasks` al remitente rompería los permisos. Los avisos de la Fase 5 (`status`, `done`) son los que le avisarán al remitente sin abrir el panel. | C |
| 94 | **(1 dic) Retirar borra la conversación, los toques y lo leído de ese envío.** La ficha regresa a mi Por hacer sin remitente. | «Vuelve a tu Por hacer, sin remitente»: ya no hay con quién conversar, y si se vuelve a enviar empieza limpia. | C |
| 95 | **(1 dic) En el teléfono, «Enviados» se queda en el encabezado como icono** hasta que la Fase 6 traiga el anillo de Enviados. El prototipo lo quita del encabezado porque tiene el anillo. | Sin anillo no habría otra forma de abrir Enviados en el teléfono. | C |
| 96 | **(1 dic) La Fase 4 se construyó encima de la rama de la Fase 3** (PR apilado) mientras las Fases 3 y 7 esperaban el «publícalo» de Mixel. Se publica después de la 3. | Mixel pidió avanzar sin esperarlo, y las sesiones no podían fusionar solas. La 4 necesita la hoja y la capa de datos de la 3. | C |
| 97 | **(1 dic) Los avisos los crea la base con triggers** sobre `tasks` (enviar, mover, retirar), `comments` y `nudges`; la app no los escribe (migración `20261202015418_campana.sql`). Uno solo vivo por pendiente: el `status`/`done` nuevo reemplaza al que no se ha visto, y lo mismo el `comment`/`reply`. `mis_avisos()` los da con el título del pendiente. «Visto» lo marcan las acciones al abrir la ficha, la conversación o Enviados, y un trigger al mover la recibida. | `04`: «creado por la operación que lo origina». Así ningún camino (otra pantalla, otra función) se salta un aviso. El remitente no puede leer la fila del otro, y el título sale de la función. | C (Mixel autorizó avanzar sin él) |
| 98 | **(1 dic) Dentro de «todo lo demás», la campana pone lo más nuevo arriba.** El prototipo los ordena por columna y luego por Enviados. | `04` solo fija rojos, verdes y resto. Por hora es lo que se espera de una campana. | C |
| 99 | **(1 dic) Cuando alguien dado de alta entra por primera vez, el cambio de su id no genera avisos.** El trigger solo cuenta como envío si cambia `sent_at`. | La decisión 74 pasa el id provisional a todas sus filas: sin esto, cada pendiente que ya le habían mandado volvería a sonar como «te envió un pendiente». | C |
| 100 | **(1 dic) Empezar, «Ahora no» y cerrar el día son funciones de la base** (`empezar_dia`, `posponer_dia`, `cerrar_dia`; migración `20261202020608_el_dia.sql`), con el día y la hora del usuario. `cerrar_dia` rechaza antes de las 17:00 locales (`workspaces.close_from`) y sin día empezado. El día en que se termina algo lo registra un trigger en `activity_days` (el avance que sube ya lo hacía `cambiar_avance`, decisión 83). El tablero aplica lo mismo al instante con `aplicarPlan` y `contarDia` (`src/lib/tablero/dia.ts`). | Empezar mueve varias fichas y guarda el plan: no puede quedar a medias. La hora de cierre no se le cree al navegador (`05`). | C (Mixel autorizó avanzar sin él) |
| 101 | **(1 dic) «Se abrió solo hoy» se guarda al abrirse, no al decir «Ahora no»**, como el prototipo (`prompted`). Si se cierra con Esc o tocando afuera, tampoco se vuelve a abrir solo ese día. | `02` §8: «una vez al día». Así no se repite aunque se recargue con el diálogo abierto. | C |
| 102 | **(1 dic) En «Cerrar mi día» las fichas del plan van en el orden del tablero** (columna y posición). El prototipo las pone en el orden en que se eligieron. | La base no guarda ese orden (`day_plan_items` no tiene posición) y al recargar se perdería; el del tablero es el mismo siempre. «Ya traes en Hoy» sí va por puntaje, como el prototipo. | C |
| 103 | **(1 dic) En el teléfono, «Enviados» sale del encabezado: lo abre su anillo** en la tira de arriba, como el prototipo. Reemplaza la decisión 95. | Ya existe el anillo de Enviados. | C |
| 104 | **(1 dic) El modo concentración no se guarda** (al recargar, sale) y Esc no lo apaga mientras haya una hoja, la campana o el menú abiertos: primero cierra eso. | `02` §13: «No se guarda entre sesiones». Un Esc no debe deshacer dos cosas a la vez. | C |
| 105 | **(1 dic) `/prueba` abre con «Empezar mi día» ya visto hoy**; `?dia=nuevo` lo abre solo y `?dia=empezado` / `?dia=cerrado` traen un plan con lo de Hoy y el reporte de En revisión. | Así las pruebas de las demás fases no se topan con el diálogo, y la Fase 6 prueba cada estado del día. | C |
| 106 | **(1 dic) La Fase 6 se construyó encima de la rama de la Fase 7** mientras la 7 esperaba el «publícalo» de Mixel; al publicarse la 7 se pasó encima de `main`. | La 6 pone las escenas, el reloj del pie y el confeti de la 7. | C |
| 107 | **(2 dic) Sin red no se pierde nada:** si un cambio no llega por falta de conexión (el navegador dice que no hay red o la llamada no salió), se queda en la cola y se vuelve a mandar en orden al regresar la red (o cada 15 s). Arriba sale «Sin conexión…»; al guardarse, «Volvió la conexión. Ya se guardó lo pendiente.»; cerrar la página con algo pendiente pide confirmación. Si la base rechaza el cambio, se recarga el tablero como antes. Al volver la red se relee el tablero. En `/prueba`, sin red el repositorio en memoria falla igual que el servidor (`src/lib/tablero/sin-conexion.ts`). | `10`, D: «Sin conexión. No se pensó.» y la meta de la Fase 8 es «sin perder datos». Antes, el cambio se quedaba en pantalla sin guardarse y se perdía al recargar. | C (Mixel autorizó avanzar sin él) |
| 108 | **(2 dic) La accesibilidad se revisa sola en cada PR**: axe-core (`@axe-core/playwright`, WCAG 2.1 A y AA) recorre el tablero, la hoja, crear, filtros, Enviados, la campana, empezar y cerrar el día, en claro, oscuro, de noche, compacto y en concentración, en escritorio y teléfono; y un recorrido solo con teclado (`e2e/teclado.escritorio.spec.ts`). Los anillos Hoy y Enviados se llaman como se ven («0/4 Hoy») y el detalle va como descripción. | `03`, «Accesibilidad». WCAG 2.5.3 pide que el nombre accesible contenga el texto visible. | C |
| 109 | **(2 dic) El desenfoque del vidrio se queda igual en el teléfono** por ahora. En emulación (390 px, CPU 4× más lenta) no cambia nada quitarlo; falta medirlo en un teléfono de gama media real. | No hay evidencia para cambiar el diseño; la emulación no reproduce la tarjeta gráfica del teléfono. | C |

## Referencias que se consultaron

- **Motivación:** principio del progreso (Amabile), efecto de gradiente hacia la meta, progreso dotado; estudios sobre rachas y sobre tablas de posiciones que generan envidia. De ahí: racha sí, tabla de posiciones no.
- **Planear:** hacer un plan concreto libera la mente de pendientes (Masicampo y Baumeister); rituales de planeación y cierre de Sunsama.
- **Captura rápida:** la entrada rápida de Things 3.
- **Filtros:** guías de Baymard. **Agrupación:** región común, de Nielsen Norman Group.
- **Degradados:** paradas con curva de desaceleración e interpolación en OKLab para evitar la zona gris.
- **Urgente:** Microsoft Teams reenvía un mensaje urgente cada 2 minutos durante 20; sin reglas, se abusa. De ahí el límite de un toque al día.
- **Porcentaje:** en el foro de Asana piden un deslizador simple; Workfront pasa a "Completo" al llegar a 100%.
- **Concentración:** el Focus Mode de Sunsama (una sola tarea, temporizador, pausa notificaciones de Slack o Teams).
- **Pantallas de referencia:** Mobbin.

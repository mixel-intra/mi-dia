# Mi día — tablero personal de pendientes

Producto de intra. Kanban personal con ritual de inicio y cierre del día, delegación tipo correo con seguimiento, y una interfaz sobria de vidrio con un cielo que cambia por hora.

## Fuente de verdad

- `prototype/index.html` es el comportamiento y la apariencia de referencia. Ábrelo y compáralo antes de dar algo por terminado.
- Si un documento contradice al prototipo, gana el prototipo. Corrige el documento.
- El prototipo guarda todo en localStorage y simula a otras personas. No copies esa arquitectura: copia las reglas y la interfaz.

## Qué leer según la tarea

- Reglas (plan, cierre, racha, toque, avance): `docs/02-reglas-de-negocio.md`
- Pantallas y textos: `docs/03-flujos-y-pantallas.md`
- Campana y avisos: `docs/04-notificaciones.md`
- Tablas y operaciones: `docs/05-modelo-de-datos.md`; el esquema vigente es `supabase/migrations/` (`db/schema.sql` es la propuesta original)
- Colores, vidrio, cielo, reloj: `docs/06-diseno.md`, `design/tokens.css`, `design/sky.json`
- Animaciones: `docs/07-animaciones.md`
- Qué sigue: `docs/08-backlog.md`
- Por qué algo es como es: `docs/09-decisiones.md`
- Lo que no está decidido: `docs/10-pendientes-abiertos.md`

Lee solo el documento que la tarea necesita. No los cargues todos.

## Reglas que no se negocian

- IMPORTANTE: el color es señal, nunca decoración. Nada de arcoíris ni degradados llamativos. Rojo = urge o vencido. Verde = hecho o avance. Azul = acento y "Hoy".
- No agregues botones, pantallas ni opciones que no estén en el prototipo o en el backlog. Menos es el criterio.
- Sin emojis en la interfaz. Iconos SVG de línea, los de `design/icons/`.
- Todos los textos de interfaz en español de México, tono directo y humano, sin signos de exclamación.
- "Hoy" significa "trabájalo hoy", no "termínalo hoy".
- El día y la hora se calculan en la zona horaria del usuario, nunca en UTC ni en la del servidor.
- Respeta `prefers-reduced-motion`: sin animaciones ni confeti.
- No construyas integraciones externas (otros calendarios, Slack, correo) hasta que el backlog lo pida.

## Criterio de diseño (la vara de Eyder, decisión 182)

La meta es un producto que pueda ganar premios de diseño sin perder potencia ni usabilidad: minimalismo extremo que sí se entiende. Tiene que dar calma y orden, no ruido.

- Si algo toma más de 2 o 3 pasos, casi seguro se puede hacer más sencillo. Entre agregar una opción y quitar un paso, quita el paso.
- Menos botones y menos texto. Icono en vez de palabra cuando se entiende solo («Listo» es una palomita). El texto que explica sin agregar valor se quita («Nadie», no «Nadie, se queda conmigo»).
- Nada grande ni llamativo de más. Lo que aparece debe entenderse sin instrucciones.
- No se agregan controles «por si acaso»: si la duda es entre ponerlo o no, no se pone.
- Antes de enseñar una pantalla, mírala como alguien con muchísimo trabajo: si se siente ruido, rehazla.
- Para decisiones de diseño abiertas: 2 o 3 opciones en un artefacto, con una recomendación. Los cambios chicos se deciden y se hacen.
- Lo que solo se probó en emulación se dice: Eyder prueba en su iPhone.

## Flujo de trabajo

- Una fase del backlog por sesión. Empieza en modo plan, propón el plan, y luego implementa.
- Cada regla de `docs/02-reglas-de-negocio.md` trae casos de prueba: conviértelos en pruebas automatizadas y córrelas.
- Para interfaz: toma captura de tu resultado y compárala con el prototipo a la misma hora simulada y el mismo ancho. Lista las diferencias y corrígelas.
- Al terminar una fase: actualiza `docs/BITACORA.md` (qué se hizo, qué falta, qué decidiste) y haz commit.
- Si algo no está definido, no lo supongas: anótalo en `docs/10-pendientes-abiertos.md` y pregunta.
- Al compactar, conserva la lista de archivos modificados, los comandos de prueba y la fase en curso.

## Stack y comandos

Next.js 16 (App Router) + React 19 + TypeScript + Supabase (Postgres, Auth, Realtime) + pnpm + Vitest. Sin Tailwind: el CSS se porta del prototipo y de `design/tokens.css`. Pruebas en el navegador y capturas contra el prototipo con Playwright, usando el Chrome de la máquina. Decisiones y porqués en `docs/09-decisiones.md`.

```
pnpm install       # una vez, al clonar
pnpm dev           # http://localhost:3000 (usa la base real de Supabase, ver .env)
pnpm test          # pruebas unitarias (Vitest, src/**/*.test.ts)
pnpm db:probar     # migraciones en un Postgres vacío en memoria (PGlite) + pruebas de permisos, cuentas y «hoy» (supabase/pruebas/)
pnpm revisar       # lint + tipos + pruebas + migraciones + build: correr antes de cada PR
pnpm e2e           # el tablero en Chrome (Playwright, e2e/) contra /prueba, con accesibilidad (axe) y teclado; también corre en cada PR. Solo el diseño vigente: cada prueba abre con ?nuevo (decisión 271)
pnpm capturas      # capturas del tablero y del prototipo a 1280 y 390 px en docs/capturas/fase-2/
pnpm db:nueva <nombre>   # crea supabase/migrations/<fecha>_<nombre>.sql
```

- `/api/salud` responde si la app llega a la base.
- Se entra solo con Google de intralabs.ai (`/login`); `src/proxy.ts` protege todo lo demás. `/estado` dice con qué cuenta entraste y si hay base. Configuración de Google y Supabase en `docs/despliegue.md`.
- `/` es el tablero: `src/app/page.tsx` lo carga y `src/components/tablero/` lo pinta, con CSS portado del prototipo (`tablero.css`). Las reglas de `02` son funciones puras en `src/lib/tablero/reglas.ts`, con sus pruebas. Se guarda con acciones de servidor (`src/lib/tablero/acciones.ts`): la sesión del usuario y la RLS, y las fechas las pone el servidor con las mismas reglas (decisión 77).
- Delegar (Fase 4): enviar, retirar y el toque son funciones de la base (`supabase/migrations/*_delegar.sql`); las acciones están en `src/lib/tablero/acciones-delegar.ts` y la interfaz en `PanelEnviados.tsx` y `HiloConversacion.tsx`. El tiempo real (`useTiempoReal.ts`) escucha `tasks`, `comments` y `nudges` con la RLS de cada quien.
- La campana (Fase 5): los avisos los crean triggers de la base (`*_campana.sql`); `mis_avisos()` los lee y `Campana.tsx` los pinta. Cada aviso se da por visto donde dice `docs/04`. Lo leído no desaparece (paquete 1, punto 11, `*_avisos_con_historial.sql`): `mis_avisos()` regresa nuevos y hasta 20 leídos (`leido`), y `separarAvisos` (`avisos.ts`) los parte para la campana.
- El día (Fase 6): empezar y cerrar el día son funciones de la base (`*_el_dia.sql`: `empezar_dia`, `cerrar_dia`, `posponer_dia`); las reglas (puntaje, conteo, racha, consejos, pie) están en `src/lib/tablero/dia.ts` y la interfaz en `Anillos.tsx` y `Rituales.tsx`. `page.tsx` lee el plan con `dia-servidor.ts`.
- Paquete 1 (dic 2026): los requerimientos y su prototipo viven fuera del repo (`../mi-dia-paquete-1/`) y mandan sobre `prototype/index.html` en lo que tocan (decisión 123); las reglas están en `docs/02` §17 y el avance por bloques en `docs/08`. «Mi etiqueta» es de cada persona: tablas `labels` y `task_labels` (`*_mi_etiqueta.sql`), reglas en `src/lib/tablero/etiquetas.ts`, campo en `CampoEtiqueta.tsx`; estilos del paquete en `paquete1.css`. Ya no hay prioridad. Repetir (punto 6): reglas en `src/lib/tablero/repetir.ts`, tablas `recurrences` y `task_recurrences` y la función `crear_repetida` (`*_repetir.sql`), campo en `SelectorRepetir.tsx`; las fichas de hoy se crean al abrir (`page.tsx`) y al cambiar de día. Enviados y tarjetas (puntos 7 a 10): visto bueno, regresar y eliminar una enviada son funciones de la base (`*_enviados_y_tarjetas.sql`: `dar_visto_bueno`, `regresar_ficha`, `eliminar_enviada`) y se mandan cuando su aviso ya no se puede deshacer (decisión 131); el avance se arrastra desde la tarjeta (`FichaTarjeta.tsx`). `/prueba?visto` trae una enviada esperando mi visto bueno. Configuración, archivo y buscador (puntos 12 y 13): reglas en `src/lib/tablero/configuracion.ts`; perfil (`users.role`, `status`, `photo`, `archive_days`), `tasks.archived_at` y las funciones `archivar_hechas` y `desarchivar` en `*_configuracion_y_archivo.sql`; interfaz en `Configuracion.tsx`, `Buscador.tsx`, `ListaRepetidas.tsx`, `MarcaEtiqueta.tsx` y `MenuPerfil` (`Vista.tsx`). El tablero no carga lo archivado; va aparte, para el buscador. Cierre del día y cuenta (punto 14): veredicto, ritmo, cortes y «adelantar algo» en `src/lib/tablero/dia.ts`; `cerrar_dia` (cuenta lo que hoy pasó a En revisión) y `adelantar_dia` en `*_cierre_y_cuenta.sql`. `/prueba?dia=empezado` a las 13:30 enseña «Vas atrás».
- Paquete 2 (dic 2026): `../mi-dia-paquete-2/CAMBIOS-paquete-2.md` manda en lo que toca (decisiones 154 a 162; reglas en `docs/02` §22). Bienvenida al abrir (`Bienvenida.tsx`, reglas en `src/lib/tablero/bienvenida.ts`) sobre una foto de fondo (`Fondo.tsx`, `public/fondos/` y sus copias chicas en `public/fondos/suave/`); el cielo dibujado ya no se pinta. Estilos en `paquete2.css`. La foto del día y el fondo de columna se guardan por equipo (`useGuardado.ts`), no en la base. En teléfono el título es la columna a la vista (`TituloColumna.tsx`). «Empezar mi día» ya no se abre solo. Enviados tiene «Te toca» (`meToca` en `delegar.ts`). `/prueba?home` enseña la bienvenida (sin `?home` entra directo al tablero, para las demás pruebas).
- Pulido del paquete 2 (5 dic, decisiones 163 a 170; reglas en `docs/02` §23; estilos en `pulido.css`): columnas y fichas ya no llevan `backdrop-filter`. La ficha que ya existe es panel lateral (`.hoja.ficha.con-datos`); crear va al centro y, en teléfono, es una hoja corta (`.corta`, en `HojaFicha.tsx`) con «Más opciones». Configuración tiene sección «Archivo». En teléfono: columnas sin marco, icono de Enviados arriba, «Cómo vas» en el menú (`comoVas` en `dia.ts`) y una lupa flotante (`.fab-buscar`) que abre `Buscador.tsx` a pantalla completa (decisión 171).
- Ajustes del 6 dic (decisiones 172 a 177; `docs/02` §24): la foto y la paleta van con la hora, no con el sistema (`Cielo.tsx` pone `data-theme="light"` de día y `data-night` de noche). La bienvenida solo dice «Ver tablero». En teléfono, crear es una tarjeta arriba (`.arriba`; empieza `.corta` y «Más detalles» la abre completa ahí mismo, decisión 179). «Listo» es una palomita (`.ok-btn`).
- Ajustes de la tarde del 6 dic (decisiones 183 a 187; `docs/02` §27): «Empezar mi día» está apagada (prop `empezar` de `Tablero`; en `/prueba`, `?empezar` la enseña para sus pruebas). Esc en el tablero sin nada abierto regresa a la bienvenida. En escritorio la ficha lateral se recoge al cerrar (`.closing`, en `HojaFicha.tsx`) y ni ella ni Enviados llevan palomita. Enviados se filtra por mi etiqueta (`etiquetasDeEnviados` en `delegar.ts`).
- Ajustes del 9 dic (decisiones 190 a 192; `docs/02` §29): el aviso trae el nombre de quien lo provocó (`mis_avisos().actor_nombre`, `quienFue` en `avisos.ts`). Lo que cerré y espera el visto bueno de quien me lo envió dice «En espera» (`enEspera` en `delegar.ts`, `Ficha.pideOk` y `okAt`) y `archivar_hechas` no lo toca. Las notas crecen con lo escrito. El conector tiene `dar_visto_bueno` y `regresar_ficha`. `/prueba?espera`: lo recibido pide visto bueno.
- Conversaciones (9 dic, decisiones 193 a 196; `docs/02` §30): la burbuja del encabezado (`Conversaciones.tsx`) lista las conversaciones que me tocan y las que esperan a la otra persona; reglas en `src/lib/tablero/hilos.ts` (`turnoDe`), en la base `mis_conversaciones()` y `despachar_conversacion` (`*_conversaciones.sql`, con `comment_reads.cleared_at`). La tarjeta lleva «Te toca» (`Conversacion.teToca`). Quien recibe puede pedir visto bueno al cerrar (`pedir_visto_bueno`, botón en `HojaFicha.tsx` y en la tarjeta). Noche del 9 dic (decisiones 197 a 201; `docs/02` §31): los mensajes ya no van en la campana (`sinMensajes` en `avisos.ts`, y `mis_avisos()` los excluye); el panel de chats es solo chats («Te toca» y «Esperando respuesta»); Enviados lleva «Te toca», «En espera» (prop `enEspera` de `PanelEnviados`) y «Por persona» (decisión 202, `docs/02` §32); «Visto» bajo mi último mensaje (`visto_hasta`, `marcarVistos` en `delegar.ts`); las notas topan en 196 px y se abren completas (`NotasCompletas` en `HojaFicha.tsx`). En `/prueba` ya hay una recibida «En espera» y una conversación con «Visto».
- Visto bueno en lo propio (10 dic, decisión 203; `docs/02` §33): una ficha mía ya cerrada se manda a aprobar eligiendo a quién (`tasks.ok_by`, `pedir_visto_bueno(p_tarea, p_a)` en `*_visto_bueno_en_lo_propio.sql`; `quienAprueba` y `enEspera` en `delegar.ts`; el `select.pedir-a` de `HojaFicha.tsx`). A esa persona le sale en `enviados()` con `pedida` (solo aprobar o regresar) y en `mis_avisos()` con `pedido`.
- Notas de voz (6 dic, decisión 178; `docs/02` §25): en la conversación de lo enviado, hasta 2 minutos. El audio vive en la base (`voice_notes`, `*_notas_de_voz.sql`; `mandar_nota_de_voz` y `nota_de_voz`), no en Storage. Reglas en `delegar.ts`, grabar y oír en `NotaDeVoz.tsx`, el chat en `HiloConversacion.tsx`. Las pruebas de navegador usan un tono generado como micrófono (`e2e/voz.escritorio.spec.ts`).
- Diseño nuevo (27 dic, decisiones 204 a 209; `docs/02` §34): es el de la app real; el anterior sigue en `/?antes`. Va con la prop `nuevo` de `Tablero`. Misma lógica, otra pintura: componentes en `src/components/nuevo/` (estilos `nuevo.css`, todo con prefijo `n-`), reglas en `src/lib/tablero/nuevo.ts`, «urge» en vez de «toque» en `palabras.ts`. A mano `/prueba` abre el nuevo y `?antes` el publicado; en las pruebas automáticas es al revés y se pide con `?nuevo`.
- Chats por persona, Equipo y Buscar (27 dic, decisiones 210 a 214; `docs/02` §35): reglas en `src/lib/tablero/chats.ts`, base en `*_chat_por_persona.sql` (`mi_chat`, `escribirle`, `leer_chat`, `editar_enviada`), interfaz en `src/components/nuevo/` y `chats.css`. Lo que comparten las páginas del panel va en el contexto `mundo.ts`; qué página se ve es la `pila` de `Tablero.tsx` (`ir`). `/prueba?nuevo&muchos` trae más gente.
- Teléfono y filtro (27 dic, decisiones 215 a 218; `docs/02` §36): `Telefono.tsx` (puntitos y menú de abajo que se recoge) y `Filtro.tsx` (un filtro para estado y etiqueta, en las dos vistas). Las notas van en «Más detalles» (`BotonMas` en `PanelFicha.tsx`).
- Temas en el chat y salidas (27 dic, decisiones 219 a 223; `docs/02` §37): `porTemas` en `chats.ts`, con el nombre del tema en chico y sin recuadro; con el teclado abierto el panel se ajusta (`useTeclado` en `Telefono.tsx`); la única salida de cada página va a la izquierda (`Salida` en `Panel.tsx`).
- Adjuntos y ligas (27 dic, decisiones 226 a 231; `docs/02` §38): reglas en `src/lib/tablero/adjuntos.ts`, base y Storage en `*_adjuntos_y_ligas.sql`, servidor en `nucleo-adjuntos.ts` y `/api/archivo/[id]`, lectura de ligas en `src/lib/enlaces/` (nunca pedir una dirección ajena sin pasar por `leer-liga.ts`), interfaz en `src/components/nuevo/Adjuntos.tsx` y `preparar.ts`. La base de prueba imita las tablas de Storage, no su API.
- Detalles del chat (28 dic, decisiones 232 a 235; `docs/02` §39): línea «Chat general» en `Platica.tsx`, «Visto» con `ultimoVisto` (`chats.ts`) y `mis_vistos()` (`*_vistos_del_chat.sql`), y el color de quien no tiene foto con `tonosDe` (`nuevo.ts`) y `DarCaras` (`iconos.tsx`). «Mensaje de Claude»: `comments.by_claude` lo pone la base (`*_mensajes_de_claude.sql`).
- Ya lo estoy haciendo (28 dic, decisión 236; `docs/02` §40): `tasks.doing_at`, `ponerHaciendo` y `seHace` en `reglas.ts`, `alHacer` en `Tablero.tsx`, `.n-play` y `.haciendo` en `nuevo.css`. Solo en Hoy.
- Quién está en Mi día (28 dic, decisión 237; `docs/02` §41): punto verde en `Cara` con `vivo` (`iconos.tsx`), `useQuienEsta.ts`, y `presence` con `quien_esta()` (`*_quien_esta.sql`). En `/prueba` están Ana y Sofía.
- Notificaciones del sistema (29 dic, decisiones 238 a 240; `docs/02` §42): reglas en `src/lib/notificaciones/` (`conNotificaciones` envuelve toda operación que le avise a alguien, en las acciones y en el conector), base en `*_notificaciones.sql` (`push_devices`, `push_queue`), `public/sw.js` y `useNotificaciones.ts`. Firma con el secreto `LLAVE_NOTIFICACIONES`; sin él no se ofrecen.
- Número en el icono y horario (29 dic, decisiones 241 y 242; `docs/02` §43): `useNumerito.ts` y `sw.js`; `horario.ts`, `AjusteNotificaciones.tsx` y `push_hours` con `privado.en_su_horario` (`*_horario_de_notificaciones.sql`).
- Mensajes al momento (29 dic, decisión 243; `docs/02` §44): `useTiempoReal.ts` lee el chat primero y se pone al corriente (`tocaLeer` en `al-corriente.ts`). En `/prueba`, los eventos `prueba:escribe` y `prueba:cambio` hacen de la otra persona, y `window.tardanza` imita la red.
- Adjuntar al crear y desde Claude (29 dic, decisiones 244 y 245; `docs/02` §45): clip en `Crear.tsx` y `adjuntarNueva` en `Tablero.tsx`; en el conector, `preparar_archivo` y `adjuntar_archivo` (`herramientas.ts`).
- La plática abierta y cambiar mensajes (29 dic, decisiones 246, 247 y 251; `docs/02` §46): `ConPlatica` en `Platica.tsx` recibe los detalles en `datos` y va al final; `puedoCambiar` en `chats.ts`, `editar_mensaje` y `eliminar_mensaje` en `*_cambiar_mensajes.sql` (`comments.edited_at`).
- Visor, perfil y reacciones (29 dic, decisiones 248 a 250; `docs/02` §47 y §48): `Visor.tsx`, `PanelPersona.tsx` y `visor.css`; `fotosJuntas` y `REACCIONES` en `chats.ts` (las únicas con emojis), `comments.reactions` con `reaccionar` (`*_reacciones.sql`) y `ultima_vez` (`*_ultima_vez.sql`). `/prueba?nuevo&fotos` trae fotos de Ana.
- Configuración, globos y detalles (29 dic, decisiones 253 a 256; `docs/02` §49): secciones Perfil, Chat y Notificaciones en `src/components/nuevo/Ajustes.tsx` y `ajustes.css` (las pinta `Configuracion.tsx`); colores en `src/lib/tablero/globos.ts` (`users.bubbles`), estado con duración en `estadoVigente` y `poner_estado` (`*_estado_y_globos.sql`); «Hoy ya quedó» con `hoyEnCeros` y los brillitos de «gracias» en `brillitos.ts`.
- Descargar desde el chat (29 dic, decisión 257; `docs/02` §50): `ConDescarga` en `src/components/nuevo/Adjuntos.tsx`, solo con ratón; a un lado, un archivo lleva los mismos iconos que un texto (decisión 276; en la cuadrícula `.n-mos`, todo en los tres puntos), y en grande van junto a descargar (`AccionesEnGrande.tsx`).
- Preguntas, menú y «Año nuevo» (30 dic, decisiones 258 a 260; `docs/02` §51): `preguntasSinContestar` en `chats.ts`, `.n-menos` y `.n-otros` en `Mesa.tsx`, y los fuegos artificiales en `Fuegos.tsx`.
- El ancho (30 dic, decisiones 261 y 286; `docs/02` §52): `.n-win` quita el tope de `.app` y `--n-l` es el aire a los lados, que también mueve la copia desenfocada de la foto; el reparto en monitores grandes está en «Más ancho» de `nuevo.css` y `chats.css`, y en `repartoDelEquipo`.
- Tu chat (30 dic, decisiones 262 a 267; `docs/02` §53): son `comments` de mí para mí (en `chat`, `otro === yo`), con `topic_id`, `became` y `checked`, y la tabla `topics` (`*_tu_chat.sql`, `mis_notas()`); reglas en `tu-chat.ts`, lo que se puede hacer en `useTuChat.ts` (en fila: lo que se lee mientras se guarda no pisa) y la interfaz en `TuChat.tsx` y `tu-chat.css`.
- Calendario y apartar tiempo (30 dic, decisiones 272 a 274, 277 a 281 y 283; `docs/02` §54): reglas en `src/lib/tablero/calendario.ts`, interfaz en `Calendario.tsx`, `PanelJunta.tsx` (el detalle de una junta), los colores en `colores-calendario.ts` (decisión 315), `Apartar.tsx` y `calendario.css`, estado en `useCalendario.ts`. La conexión con Google está en `src/lib/calendario/` (`juntas.ts`, `detalle.ts` y `sincronizar.ts` son puros) y `/api/calendario`; las juntas no se guardan, solo el permiso cifrado (`calendar_accounts`) y lo apartado (`focus_blocks`). Usa `GOOGLE_CALENDARIO_ID` y `GOOGLE_CALENDARIO_SECRETO`; sin ellos no se ofrece. En `/prueba`, `?juntas` abre con dos cuentas y `?juntas=falla` con una sin permiso.
- Cumpleaños y aniversarios (30 dic, decisiones 269 y 270; `docs/02` §55): reglas en `sorpresas.ts`, dibujos en `pixeles.ts`, interfaz en `Sorpresa.tsx` y `sorpresa.css`. Las fechas van en el secreto `FECHAS_DEL_EQUIPO`, nunca en el código. `/prueba?nuevo&sorpresa=cumple` o `=aniversario` (`&anos=3`, `&nina`, `&tarde`).
- Fin de año (31 dic, decisión 285; `docs/02` §56): reglas en `fin-de-ano.ts`, interfaz en `FinDeAno.tsx` y `fin-de-ano.css`; es para todos, del 31 de diciembre al 3 de enero. `/prueba?nuevo&sorpresa=fin` (`&home`, `&nina`, `&tarde`); sin eso no sale en `/prueba` aunque sea 31.
- Grupos, fijos y no molestar (31 dic, decisiones 287 a 292, 294 a 298 y 307 a 309; `docs/02` §57): reglas en `grupos.ts` y `monito.ts`, estado en `useGrupos.ts`, interfaz en `Grupo.tsx`, `Arrobas.tsx`, `ListaChats.tsx`, `Monito.tsx` y `grupos.css`. La base está en `*_grupos.sql` y el servidor en `nucleo-grupos.ts` (`groups`, `group_members`, `group_events`, `comments.group_id`, `chat_prefs`, `busy_times`); lo ocupado que ve el equipo sale de `ratosOcupados` (`calendario.ts`). En las pruebas automáticas, `/prueba` los trae con `?grupos`. El estado en la foto es `Senal` (`iconos.tsx`) y sale de `DarCaras`; los tres puntos de cualquier mensaje son `Acciones` (`Platica.tsx`), también en Tu chat. Editar es `EditarAqui` (`Platica.tsx`), dentro de la burbuja; el texto se guarda con `limpiarMensaje` (`chats.ts`), que respeta los renglones, y de varios mensajes sale una ficha por persona con `pendientesDeChat` (`tu-chat.ts`; `fila` en `Crear.tsx`), y `useVarios` (`AccionesEnGrande.tsx`) reacciona o destaca todo lo seleccionado (decisiones 299 a 304).
- Más para el avatar (31 dic, decisión 312; `docs/02` §60): las partes están en `monito.ts` y se eligen en `TuMonito` (`Ajustes.tsx`). Una opción nueva va al final de su lista: se guarda su número.
- Robots (31 dic, decisiones 313, 314 y 317; `docs/02` §61; cómo se conecta uno, `docs/robots.md`): reglas y dibujo en `robots.ts`, estado en `useRobots.ts`, servidor en `nucleo-robots.ts` y `/api/robot/[secreto]` (`src/lib/robots/mensaje.ts`), base en `*_robots.sql` (`robots`, `group_robots`, `comments.robot_id`, `users.makes_robots`), interfaz en `Robots.tsx`, `Bichito.tsx` y `robots.css`. En las pruebas automáticas, `/prueba?nuevo&grupos&robots`.
- `/prueba` (solo en desarrollo; 404 en producción) es el tablero con los datos de ejemplo del prototipo en memoria: para probar sin tocar la base y para `pnpm e2e`. Con `?vacio`, sin fichas. Con `?dia=nuevo` el día está sin abrir; `?dia=empezado` y `?dia=cerrado` traen el plan de hoy (sin `?dia`, ya se abrió hoy y no estorba a las demás pruebas).
- Conector de Claude (MCP, decisión 115): `src/app/api/mcp` y `src/lib/mcp/` (herramientas sobre el mismo núcleo que la página: `src/lib/tablero/nucleo.ts` y `nucleo-delegar.ts`), permiso en `src/app/oauth/`. Cómo se conecta y cómo agregar herramientas: `docs/conector-claude.md`. Lee los chats sin marcarlos como leídos y escribe en grupos (decisión 318; `docs/02` §62). Cualquier operación nueva del tablero va en el núcleo, para que la página y Claude la compartan.
- `.env` está en el repo y solo lleva valores públicos (URL y llave pública de Supabase). Un secreto nunca va ahí: va en `.env.local` (ignorado) o en los secretos del repo en GitHub.

## Cómo trabajamos (Mixel y Eyder, cada quien con su Claude)

- Al empezar cualquier pedido: `git checkout main && git pull`. Luego una rama nueva por pedido (`cambio/<tema-corto>`).
- Al terminar: `pnpm revisar`, commit, `git push -u origin <rama>` y `gh pr create` con un resumen en español de qué cambió y cómo se comprobó. Dale a la persona el link del PR.
- Se publica solo cuando la persona lo pide («publícalo», «súbelo»): `gh pr merge --squash --delete-branch`. Al llegar a `main`, GitHub Actions corre la revisión y, si pasa, publica en Vercel (job «publicar», unos 3 minutos; `gh run watch`), y Supabase aplica las migraciones nuevas. Después comprueba `/api/salud` en la dirección de producción (`docs/despliegue.md`). No conectes la integración de Git de Vercel: en el plan gratis solo publica los commits de Mixel.
- Base de datos: todo cambio es un archivo nuevo en `supabase/migrations/` (`pnpm db:nueva`). Nunca edites una migración ya fusionada, nunca corras SQL de escritura a mano contra la base real, y toda tabla nueva lleva RLS (`pnpm db:probar` falla si no).
- **La base real empieza y sigue sin datos de ejemplo**: hay una sola base y `pnpm dev` también la usa. Los datos de ejemplo del prototipo viven solo en `supabase/pruebas/datos-de-ejemplo.ts` y se cargan en memoria. No crees `supabase/seed.sql` (`pnpm db:probar` falla si existe).
- Permisos: cada política nueva lleva su prueba en `supabase/pruebas/` con `comoUsuario()` (rol `authenticated` y `auth.uid()` simulado). Cualquier fecha que se guarde sale de `public.hoy()`; en la app, de `src/lib/tiempo` (decisión 72).
- Si `main` cambió mientras trabajabas, `git pull --rebase origin main` antes del PR. Si dos migraciones chocan, renombra la tuya con una fecha más nueva.

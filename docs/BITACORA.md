# Bitácora de construcción

Claude Code: al terminar cada sesión agrega una entrada **arriba**. La siguiente sesión empieza leyendo solo la entrada más reciente, no toda la conversación anterior.

Formato de cada entrada:

```
## 2 de enero de 2027 · Fin de año termina antes

**Hecho:** fin de año sale el 31 y el 1 de enero nada más (decisión 325), y lo que espera mi respuesta en el chat lleva un aro punteado (`docs/02` §68). En las sorpresas sale el avatar de cada quien (§55, decisión 326).

## AAAA-MM-DD · Fase N · título corto
**Hecho:** qué quedó funcionando, con evidencia (pruebas que pasan, comando, captura).
**Falta de esta fase:** lo que no se alcanzó.
**Decisiones tomadas:** las que no estaban en los documentos, y por qué.
**Dudas para Mixel o Eyder:** lo que hubo que suponer. Pásalas también a `10-pendientes-abiertos.md`.
**Siguiente paso:** lo primero que debe hacer la próxima sesión.
```

---

## 2027-01-01 · Quién leyó, dictado y citas en el chat
**Hecho:** `docs/02` §64 a §66 y §68 (avisos en placas). Base nueva en `20270101120000_citas_en_el_chat.sql` (`invites`, `anotar_citas`, `mis_citas`); lectura de Google en `src/lib/calendario/citas.ts`; interfaz en `Platica.tsx`. El menú de mi foto lleva iconos. `/privacidad` al día.
**Falta de esta fase:** el visto bueno de Eyder; probar una cita real entre dos cuentas (solo con un Google simulado) y el dictado en un iPhone.
**Decisiones tomadas:** 320 a 324.
**Dudas para Mixel o Eyder:** si una foto se puede mandar original (hoy baja a 2000 px, decisión 227).
**Siguiente paso:** publicarlo si le late.

---

## 2027-01-01 · El orden de Configuración
**Hecho:** grupos, Apariencia y Notificaciones completas, «Se repiten» ahí mismo y el menú de mi foto más corto (`Configuracion.tsx`, `Ajustes.tsx`, `Mesa.tsx`, `ajustes.css`). Pruebas de navegador al día.
**Falta de esta fase:** el visto bueno de Eyder y verlo en un iPhone.
**Decisiones tomadas:** 319.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicarlo si le late.

---

## 2027-01-01 · Claude en los grupos y los chats
**Hecho:** `ver_chats` y `ver_chat`; `escribir_mensaje` y `adjuntar_archivo` también a un grupo (`src/lib/mcp/`). Sin cambios en la base. Pruebas en `herramientas.test.ts`.
**Falta de esta fase:** probarlo con un Claude conectado de verdad, ya publicado.
**Decisiones tomadas:** 318.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** lo demás que puede pedirse desde Claude (`10`, «Más para Claude»).

---

## 2026-12-31 · Los robots, conectados
**Hecho:** `*_robots.sql`, `/api/robot/[secreto]`, `nucleo-robots.ts` y `useRobots.ts` contra la base. Pruebas de la base, de la dirección y de navegador. Guía en `docs/robots.md`.
**Falta de esta fase:** que Larry conecte el primero de verdad.
**Decisiones tomadas:** 317.
**Dudas para Mixel o Eyder:** si los robots deben contestar.
**Siguiente paso:** lo que pida Larry al usarlo.

---

## 2026-12-31 · Colores del calendario y detalle de una junta
**Hecho:** paleta propia (`colores-calendario.ts`) que se elige en Configuración, y `PanelJunta.tsx` más limpio. Pruebas de unidad y de navegador.
**Falta de esta fase:** el visto bueno de Eyder.
**Decisiones tomadas:** 315 y 316.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicarlo cuando Eyder lo pida.

---

## 2026-12-31 · Robots en los grupos, la interfaz
**Hecho:** `robots.ts`, `useRobots.ts`, `Robots.tsx`, `Bichito.tsx` y su lugar en el grupo, con pruebas de unidad y de navegador. En la foto del grupo ya sale el nombre de cada quien y el letrero no se queda pegado.
**Falta de esta fase:** la base y `/api/robot/…`. Sin eso la app real no los ofrece.
**Decisiones tomadas:** 313 y 314.
**Dudas para Mixel o Eyder:** cómo manda Larry sus mensajes hoy, por webhook o con un bot.
**Siguiente paso:** si a Eyder le gusta, la migración y la dirección.

---

## 2026-12-31 · Más para el avatar
**Hecho:** quince partes en cuatro pestañas y un dado (`monito.ts`, `TuMonito` en `Ajustes.tsx`, `*_mas_avatar.sql`). Pruebas de unidad, base y navegador; vista a 1280 y 390 px, emulado.
**Falta de esta fase:** verlo en un iPhone de verdad.
**Decisiones tomadas:** 312.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicarlo cuando Eyder lo pida.

---

## 2026-12-31 · Quitar a alguien del equipo
**Hecho:** `privado.quitar_del_equipo(correo)` y su primera baja (`*_quitar_del_equipo.sql`), con prueba de que no queda rastro y de que lo de los demás sigue igual.
**Falta de esta fase:** borrar su carpeta en Storage, a mano, desde Supabase.
**Decisiones tomadas:** 311.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicarlo cuando Eyder lo pida.

---

## 2026-12-31 · Fuegos en el chat con 🎆
**Hecho:** un mensaje con 🎆 lanza una ráfaga sobre el chat, con los fuegos de «Año nuevo» (`rafaga` en `Fuegos.tsx`, `lanzaFuegos` en `globos.ts`). Pruebas de unidad y de navegador.
**Falta de esta fase:** quitarlo cuando Eyder lo pida.
**Decisiones tomadas:** 310.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** quitarlo pasado el año nuevo.

---

## 2026-12-31 · La base de los grupos
**Hecho:** grupos, fijar, silenciar, no molestar, ocupado y avatar ya se guardan (`*_grupos.sql`, `nucleo-grupos.ts`), con tiempo real, archivos, voz, reacciones y notificaciones que respetan el silencio. Pruebas de permisos y del servidor contra la base en memoria. La página de privacidad dice qué ve el equipo.
**Falta de esta fase:** verlo con dos cuentas reales y recibir una notificación de grupo en un iPhone; eso solo se puede ya publicado.
**Decisiones tomadas:** 307 a 309.
**Dudas para Mixel o Eyder:** si Claude debe poder escribir en grupos.
**Siguiente paso:** publicar cuando Eyder lo pida, y probar un grupo entre dos personas.

---

## 2026-12-31 · Lo que Eyder pidió al ver los grupos
**Hecho:** «Nuevo grupo» al pie, foto de grupo, avatar por partes y poses, el círculo de pregunta en grupos, la señal del estado en la foto y hasta cuándo se queda, y los tres puntos en Tu chat, con edición sin plazo (migración `*_lo_mio_como_los_demas.sql`). También: editar en la misma burbuja, renglones en todos los mensajes (y los de Claude) y seleccionar varios (una ficha por persona, reaccionar y destacar), «¿Descartar?» antes de tirar lo escrito y el monito dice cómo está. Con pruebas. Visto en Chrome a 1280 y 390 px; falta un iPhone real.
**Falta de esta fase:** la base de los grupos, como en la entrada de abajo; ahí van también los 30 días de historial y el avatar.
**Decisiones tomadas:** 294 a 306.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** con el visto bueno de Eyder, la migración de grupos.

---

## 2026-12-31 · Grupos en muestra
**Hecho:** grupos, etiquetar, fijar, silenciar, no molestar, «En junta», hacer pendiente, monito y dos detalles del teléfono, en `/prueba` y con pruebas. Visto en Chrome a 1280 y 390 px; falta un iPhone real.
**Falta de esta fase:** la base (tablas, permisos y sus pruebas), el tiempo real y que las notificaciones respeten el silencio. Hasta entonces nada de eso se ofrece en la app real. Lo que sí ya sirve sin base: hacer pendiente, Destacados recogido, el menú de los mensajes, las duraciones del estado y los detalles del teléfono.
**Decisiones tomadas:** 287 a 292.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** con el visto bueno de Eyder, la migración de grupos.

---

## 2026-12-31 · La hora de 12 a 1 de la mañana en iPhone
**Hecho:** en los chats decía «:07» en vez de «0:07»: Safari ya manda la hora con un solo cero y se lo quitábamos. Comprobado en el motor de Safari de la Mac y con prueba de unidad.
**Falta de esta fase:** nada.
**Decisiones tomadas:** ninguna.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** el de la entrada anterior.

---

## 2026-12-31 · El contador de fin de año
**Hecho:** junto al 2027 corre lo que falta para las doce, en la zona de cada quien (`Contador` en `FinDeAno.tsx`), con pruebas. Visto en Chrome a 1280, 760, 390 y 360 px.
**Falta de esta fase:** nada.
**Decisiones tomadas:** 293.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** el de la entrada anterior.

---

## 2026-12-30 · Aire a los lados
**Hecho:** la ventana deja más aire a los lados desde 1500 px de pantalla (`--n-l` en `nuevo.css`), con sus pruebas en `e2e/nuevo-ancho.escritorio.spec.ts`.
**Falta de esta fase:** nada.
**Decisiones tomadas:** 286.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** el de la entrada de abajo.

---

## 2026-12-30 · Las pruebas de navegador, repartidas
**Hecho:** en GitHub, las 174 de `pnpm e2e` corren en cuatro máquinas a la vez. Comprobado que las cuatro partes suman todas, sin repetir.
**Falta de esta fase:** nada.
**Decisiones tomadas:** 282.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** el de la entrada de abajo.

---

## 2026-12-31 · Fin de año, y el calendario con Chats abierto
**Hecho:** «Prende el último cohete» en el inicio o adentro, la animación con el año nuevo y los monitos sobre el número hasta el 3 de enero. Los fuegos del fondo solo salen en el inicio. El calendario ya no se sale por la derecha al abrir Chats. En `/prueba`, de madrugada, los mensajes de ejemplo «de hoy» aún no pasaban y abrir un chat trababa la página; ahora se recorren (la app real no lo tenía: ahí la hora la pone la base). Con pruebas de unidad y de navegador.
**Falta de esta fase:** verlo en un iPhone real (solo se probó en emulación) y oír la música.
**Decisiones tomadas:** 285.
**Dudas para Mixel o Eyder:** cuándo quitar el fondo «Año nuevo» como el de fábrica.
**Siguiente paso:** lo que Eyder elija de la muestra: grupos, chats fijos, no molestar y «En junta».

---

## 2026-12-30 · Flechas de Chats y horas en mi chat
**Hecho:** la flecha de Chats va en la orilla derecha en la computadora, la de mis temas apunta arriba o abajo, y mi chat dice la hora bajo cada grupo de mensajes.
**Falta de esta fase:** nada.
**Decisiones tomadas:** 284.
**Dudas para Mixel o Eyder:** grupos, no molestar, «En junta» y fin de año van en una muestra aparte.
**Siguiente paso:** lo que Eyder elija de la muestra.

---

## 2026-12-30 · Festivos y lo de todo el día, en el detalle
**Hecho:** lo de todo el día o de varios días dice «Evento» en vez de «Junta», y los calendarios que solo se pueden ver (días festivos) ya no ofrecen «Cambiarla en Google». Visto antes con el calendario real de Mixel; con pruebas de unidad, de base y de navegador.
**Falta de esta fase:** nada.
**Decisiones tomadas:** ninguna.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** Outlook e iCloud.

---

## 2026-12-30 · El detalle de una junta, en Mi día
**Hecho:** picar una junta abre su detalle en el panel, con todo lo que Google da de ella (`detalle.ts`, `PanelJunta.tsx`). En monitores grandes el calendario le hace lugar al panel. `/privacidad` ya dice todo lo que se lee. Con pruebas de unidad y de navegador en computadora y teléfono.
**Falta de esta fase:** verlo con juntas reales, ya publicado.
**Decisiones tomadas:** 283 (cambia la 279 en que ya no se abren en Google).
**Dudas para Mixel o Eyder:** si «Cambiarla en Google», hasta abajo, se queda o se quita.
**Siguiente paso:** Outlook e iCloud.

---

## 2026-12-30 · Los mismos iconos en fotos y archivos
**Hecho:** al pasar encima de una foto o un archivo salen a un lado estrella, emoji y responder o tres puntos, como en el texto; descargar sigue encima (`Platica.tsx`).
**Falta de esta fase:** nada.
**Decisiones tomadas:** 276 (cambia la 257).
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** la conexión de calendarios.

---

## 2026-12-30 · Conectar Google Calendar
**Hecho:** cada quien conecta una o varias cuentas de Google desde el calendario o en Configuración. Sus juntas salen en Mi día, cuentan para lo que viene y para los choques, y «Entrar» sale 5 minutos antes. Lo que se aparta se guarda en Google y se mantiene igual de los dos lados. Ya no hay juntas de ejemplo. Probado con un Google simulado, incluida una prueba de punta a punta contra las migraciones (`calendario-completo.test.ts`). El proyecto de Google ya está dado de alta y en producción, y `/privacidad` dice qué se hace con los calendarios.
**Falta de esta fase:** guardar los dos secretos (`despliegue.md`) y probarlo con una cuenta real. Outlook e iCloud.
**Decisiones tomadas:** 277 a 281.
**Dudas para Mixel o Eyder:** cuál sigue y si se pide la verificación de Google (`10`, B18).
**Siguiente paso:** poner los secretos, publicar y conectar una cuenta real.

---

## 2026-12-30 · La campana y lo que viene no se mueven
**Hecho:** al abrir Chats, lo que viene se queda a la vista y la campana en su lugar (`calendario.css`). Al abrir una ficha tampoco se mueven.
**Falta de esta fase:** nada.
**Decisiones tomadas:** ninguna nueva.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** la conexión de calendarios.

---

## 2026-12-30 · Mis temas entran recogidos
**Hecho:** en «Tú», los temas y su buscador siempre entran recogidos (`TuChat.tsx`); se abren con la flecha o al llegar con un mensaje arrastrado.
**Falta de esta fase:** nada.
**Decisiones tomadas:** 275.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-30 · Calendario con juntas de ejemplo
**Hecho:** página de calendario (día, semana y mes), apartar tiempo desde un pendiente y lo que viene junto al título, en compu y teléfono (`Calendario.tsx`, `Apartar.tsx`, `useApartados.ts`, `calendario.ts`, `*_apartar_tiempo.sql`).
**Falta de esta fase:** conectar las cuentas (Mixel) y verlo en un iPhone de verdad.
**Decisiones tomadas:** 272 a 274.
**Dudas para Mixel o Eyder:** qué calendarios se conectan y con qué permiso (`10`, B18).
**Siguiente paso:** la conexión; las juntas de verdad entran donde hoy está `juntasDeEjemplo`.

---

## 2026-12-30 · Pruebas solo del diseño vigente
**Hecho:** se quitaron las pruebas de navegador del diseño anterior y lo que sigue vivo se reescribió contra el nuevo (`escritorio`, `teclado`, `telefono`, `voz`, `sin-conexion`, `enviadas` y `configuracion` en `e2e/`). De 333 pasan a ser 124; en una Mac, de 3 minutos a 1.2.
**Falta de esta fase:** nada.
**Decisiones tomadas:** 271.
**Dudas para Mixel o Eyder:** cuándo se retira `/?antes`, que ya no tiene pruebas de navegador.
**Siguiente paso:** publicar cuando Mixel lo pida.

---

## 2026-12-30 · Cumpleaños y aniversarios
**Hecho:** la sorpresa llega al tablero, se abre a pantalla completa y deja un recuerdo hasta que acabe el día (`Sorpresa.tsx`, `pixeles.ts`, `sorpresas.ts`), en compu y teléfono. Las fechas están en el secreto `FECHAS_DEL_EQUIPO`.
**Falta de esta fase:** verlo en un iPhone de verdad y oír la música ahí.
**Decisiones tomadas:** 269 y 270.
**Dudas para Mixel o Eyder:** confirmar el cumpleaños de Joss (`10`, B20).
**Siguiente paso:** el calendario con juntas de ejemplo.

---

## 2026-12-30 · Tu chat
**Hecho:** chat para uno mismo con temas, listas, elegir varios, hacer pendiente y mural por tema, en compu y teléfono (`TuChat.tsx`, `useTuChat.ts`, `tu-chat.ts`, `*_tu_chat.sql`).
**Falta de esta fase:** verlo en un iPhone de verdad.
**Decisiones tomadas:** 262 a 267.
**Dudas para Mixel o Eyder:** el calendario espera la conexión de Mixel y las sorpresas esperan los datos de cada persona (`10`, B18 y B20).
**Siguiente paso:** lo que se destrabe primero de esas dos.

---

## 2026-12-30 · Todo el ancho en monitores grandes
**Hecho:** la ventana va de orilla a orilla y las columnas de Mi día y de Equipo se reparten el ancho (`nuevo.css`, `chats.css`, `repartoDelEquipo`). Medido en Chrome a 1280, 1440, 1728, 1920 y 3008 px, con y sin Chats y ficha (`e2e/nuevo-ancho.escritorio.spec.ts`).
**Falta de esta fase:** nada.
**Decisiones tomadas:** 261.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Mixel lo pida.

---

## 2026-12-30 · Preguntas sin contestar, menú que se recoge y «Año nuevo»
**Hecho:** contorno azul en el chat mientras no contesto una pregunta (`preguntasSinContestar` en `chats.ts`), menú con raya y flecha (`.n-menos` y `.n-otros` en `Mesa.tsx`) y fondo con fuegos artificiales (`Fuegos.tsx`; la foto se generó con Higgsfield).
**Falta de esta fase:** verlo en un iPhone de verdad.
**Decisiones tomadas:** 258 a 260.
**Dudas para Mixel o Eyder:** calendario, chat para uno mismo y cumpleaños están como propuesta, sin construir (`10`, B18 a B20).
**Siguiente paso:** construir lo que Eyder elija.

---

## 2026-12-29 · Descargar desde el chat
**Hecho:** al pasar encima de un archivo, descargar y tres puntos con lo demás (`ConDescarga` en `Adjuntos.tsx`). Además, el buscador de Configuración > Archivo medía 230 px de alto; ya es de un renglón.
**Falta de esta fase:** nada.
**Decisiones tomadas:** 257.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-29 · Configuración, globos de color y dos detalles
**Hecho:** Configuración con Chat (color e intensidad de los globos), Notificaciones (el horario se mudó del menú) y Perfil con estado que dura lo que elijas. El pixelito duerme cuando Hoy queda en ceros y «gracias» suelta brillitos.
**Falta de esta fase:** verlo en un iPhone de verdad.
**Decisiones tomadas:** 253 a 256.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** lo que pida Eyder.

---

## 2026-12-29 · La plática, abierta y al final
**Hecho:** en la ficha van Detalles y Movimientos recogidos y la plática abierta al final (`ConPlatica`). La reacción va debajo del mensaje, en su pastilla.
**Falta de esta fase:** verlo con el teclado del iPhone.
**Decisiones tomadas:** 251 (corrige la 246) y 252.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-29 · Visor, perfil y reacciones
**Hecho:** visor de fotos y PDF (`Visor.tsx`), fotos seguidas en cuadrícula, perfil de cada persona (`PanelPersona.tsx`, `ultima_vez`) y siete reacciones (`reaccionar`).
**Falta de esta fase:** verlo en un iPhone de verdad (pellizcar, arrastrar) y las reacciones entre dos personas en la app real.
**Decisiones tomadas:** 248, 249 y 250.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-29 · La plática primero y cambiar mensajes
**Hecho:** la ficha abre con la plática arriba (`ConPlatica`) y los mensajes propios se editan o eliminan por 15 minutos (`editar_mensaje`, `eliminar_mensaje`). Avisos ya enseña la foto de cada quien (buscaba por nombre corto) y una señal de qué pasó.
**Falta de esta fase:** verlo entre dos personas en la app real y con el teclado del iPhone.
**Decisiones tomadas:** 246 y 247.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar (Eyder ya lo pidió).

---

## 2026-12-29 · Adjuntar al crear y desde Claude
**Hecho:** clip en la ventana de crear, para mí o para alguien más. El conector tiene `preparar_archivo` y `adjuntar_archivo`, y `ver_ficha` dice qué archivos hay.
**Falta de esta fase:** subir un archivo de verdad desde Claude: la base de prueba no imita Storage, así que se comprueba ya publicado.
**Decisiones tomadas:** 244 y 245.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida y probar con un PDF.

---

## 2026-12-29 · Mensajes al momento
**Hecho:** el chat se lee primero cuando me escriben (de 2.9 a 0.8 s con 400 ms por lectura) y se pone al corriente al reconectar o volver a la ventana.
**Falta de esta fase:** verlo entre dos personas en la app real; la reconexión de Supabase no se probó contra el servicio, solo la regla y el regreso del internet en `/prueba`.
**Decisiones tomadas:** 243.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-29 · Número en el icono y horario
**Hecho:** el icono de la app lleva lo que no he visto (`useNumerito.ts`, `sw.js`) y las notificaciones pueden sonar solo en mis días y horas (`push_hours`, `AjusteNotificaciones.tsx`).
**Falta de esta fase:** ver el número en el Dock y en el iPhone de verdad; aquí se probó imitando el icono.
**Decisiones tomadas:** 241 y 242.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-29 · Notificaciones en la Mac y el iPhone
**Hecho:** interruptor en el menú de la foto, `public/sw.js`, `src/lib/notificaciones/`, tablas `push_devices` y `push_queue` (`*_notificaciones.sql`). Una notificación cifrada salió por el servicio de Google y llegó a un Chrome limpio.
**Falta de esta fase:** poner `LLAVE_NOTIFICACIONES` en GitHub (`docs/despliegue.md`), y verlo en producción entre dos personas, en Safari y en el iPhone de Eyder.
**Decisiones tomadas:** 238 a 240.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-28 · Quién está en Mi día
**Hecho:** punto verde (`Cara` con `vivo`), `useQuienEsta`, tabla `presence` y función `quien_esta` (`*_quien_esta.sql`).
**Falta de esta fase:** verlo entre dos personas de verdad.
**Decisiones tomadas:** 237.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-28 · Ya lo estoy haciendo
**Hecho:** `tasks.doing_at` (`*_ya_lo_estoy_haciendo.sql`), `ponerHaciendo` y `seHace` en `reglas.ts`, el icono de empezar en la tarjeta y en la ficha, y el círculo azul.
**Falta de esta fase:** verlo en el iPhone de Eyder.
**Decisiones tomadas:** 236.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-28 · Detalles del chat
**Hecho:** línea «Chat general», «Visto» (`*_vistos_del_chat.sql`, `ultimoVisto`), fotos del equipo y color para quien no tiene (`tonosDe`, `DarCaras`), «Mensaje de Claude» (`*_mensajes_de_claude.sql`) y `escribir_mensaje` en el conector.
**Falta de esta fase:** ver «Visto» entre dos personas de verdad; en local lo simula la memoria. Mandar un mensaje desde Claude con el conector real.
**Decisiones tomadas:** 232 a 235.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida.

---

## 2026-12-27 · Adjuntos y vista previa de ligas
**Hecho:** `*_adjuntos_y_ligas.sql` (espacio `adjuntos`, `attachments`, `link_previews`), `nucleo-adjuntos.ts`, `src/lib/enlaces/`, `/api/archivo/[id]`, `Adjuntos.tsx` y `preparar.ts`. Dependencia nueva: `pdfjs-dist`, que solo se baja al adjuntar un PDF. Pruebas de permisos, reglas y navegador.
**Falta de esta fase:** subir y abrir un archivo contra Supabase de verdad: en local todo es en memoria y la base de prueba no trae Storage. Es lo primero que hay que revisar al publicar. También un iPhone real.
**Decisiones tomadas:** 226 a 231.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** publicar cuando Eyder lo pida y probar una foto y un PDF en producción.

---

## 2026-12-27 · Diseño nuevo: temas sin recuadro y teclado en iPhone
**Hecho:** nombre chico en vez de recuadro por tema (`Platica.tsx`, `chats.css`), `useTeclado` en `Telefono.tsx` con `huecoDelTeclado` (`nuevo.ts`), puntitos más juntos y botón de crear de vidrio. Visto en el simulador de iPhone (iOS 27.3).
**Falta de esta fase:** probarlo en un iPhone real.
**Decisiones tomadas:** 222 a 225.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** lo que Eyder diga después de probarlo.

---

## 2026-12-27 · Diseño nuevo: temas en el chat y salidas a la izquierda
**Hecho:** `porTemas` en `chats.ts` (recuadros y «N anteriores»), `Salida` y `CabezaChat` en `Panel.tsx`, encabezado del chat flotante en teléfono. Pruebas en `chats.test.ts` y `e2e/nuevo.*.spec.ts`. Sin cambios en la base.
**Falta de esta fase:** probarlo en un iPhone real.
**Decisiones tomadas:** 219 a 221.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** lo que Eyder diga después de probarlo.

---

## 2026-12-27 · Diseño nuevo: teléfono, un solo filtro y notas
**Hecho:** menú de abajo que se recoge, puntitos, Recibidos solo con algo, un filtro para estado y etiqueta (`Filtro.tsx`), placa de cada persona en teléfono, color de la barra del iPhone igual al fondo, notas en «Más detalles» e ícono de «urge» en rojo lleno. Lo de teléfono está en `Telefono.tsx`. Pruebas: `nuevo.test.ts`, `e2e/nuevo.*.spec.ts` (axe en claro y oscuro). Sin cambios en la base.
**Falta de esta fase:** probarlo en un iPhone real; solo se vio en emulación.
**Decisiones tomadas:** 215 a 218.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** lo que Eyder diga después de probarlo.

---

## 2026-12-27 · Diseño nuevo, etapa 2: Chats por persona, Equipo, Buscar y Archivo
**Hecho:** los cuatro ya son los de la muestra. Migración `20261227120000_chat_por_persona.sql` (solo agrega). Reglas en `src/lib/tablero/chats.ts`; interfaz en `src/components/nuevo/` (`ListaChats`, `PanelesChat`, `Platica`, `Equipo`, `PanelEnviada`, `Buscar`, `chats.css`) con el contexto `mundo.ts`. Pruebas: `chats.test.ts`, `chat-por-persona.test.ts` y `e2e/nuevo.*.spec.ts` (axe en claro y oscuro). Comparado con la muestra a 1440 px; en teléfono, revisado a 390 px.
**Falta de esta fase:** probarlo en un iPhone real y entre dos personas reales. Configuración sigue siendo la de siempre con la paleta nueva.
**Decisiones tomadas:** 210 a 214.
**Dudas para Mixel o Eyder:** si extrañan «Visto»; el nombre.
**Siguiente paso:** quitar el diseño anterior (`/?antes`) cuando el nuevo se asiente.

---

## 2026-12-27 · Diseño nuevo, etapa 1: tablero, menú, ficha e inicio; publicado
**Hecho:** el diseño de la muestra «Mi día, desde cero» sobre la misma lógica: `src/components/nuevo/`, reglas en `src/lib/tablero/nuevo.ts`, prop `nuevo` de `Tablero`. `guardarFicha` salió de `cerrarHoja` para guardar sin cerrar. Sin cambios en la base. Pruebas: `nuevo.test.ts`, `e2e/nuevo.escritorio.spec.ts` y `e2e/nuevo.telefono.spec.ts` (con axe en claro y oscuro).
**Falta de esta fase:** Equipo, Chats, Buscar y Configuración todavía abren los paneles de siempre con la paleta nueva. No se ha probado en un iPhone real.
**Decisiones tomadas:** 204 a 209.
**Dudas para Mixel o Eyder:** el nombre (`10-pendientes-abiertos.md`).
**Siguiente paso:** etapa 2, Equipo; después los chats por persona, que sí llevan migración.

---

## 2026-12-10 · Pedir visto bueno en lo propio
**Hecho:** una ficha mía ya cerrada se manda a aprobar eligiendo a quién (`tasks.ok_by`). Migración `20261210090000_visto_bueno_en_lo_propio.sql`: `pedir_visto_bueno(p_tarea, p_a)`, `ficha_por_confirmar`, `regresar_ficha`, `enviados()` con `pedida`, `mis_avisos()` con `pedido`, `archivar_hechas`. Pruebas en `supabase/pruebas/conversaciones.test.ts`, `hilos.test.ts` y `e2e/conversaciones.escritorio.spec.ts`.
**Falta de esta fase:** verlo con dos personas reales (en `/prueba` las demás son simuladas: solo se ve el lado de quien pide). El conector de Claude no pide visto bueno todavía.
**Decisiones tomadas:** 203.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** que Eyder lo pruebe y diga si se publica.

---

## 2026-12-09 (noche) · Ajustes tras la prueba de Eyder
**Hecho:** mensajes fuera de la campana; panel en tres partes («Te toca» con respuestas y vistos buenos, «En espera», «Esperando respuesta»), palomita centrada, línea entre filas y la fila se recoge al responder; «Visto» bajo mi último mensaje (`visto_hasta`); «Pedir visto bueno» en la tarjeta; notas con tope y vista completa; en Enviados «Te toca» dice por qué; `/prueba` trae una «En espera» y un «Visto» sin parámetros.
**Falta de esta fase:** probar en teléfono real y con dos personas reales (el «Visto» y los vistos buenos cruzados).
**Decisiones tomadas:** 197 a 202 (la 202 corrige la 198: chats solo chats; «En espera» vive en Enviados, con el título «Por persona»).
**Dudas para Mixel o Eyder:** si el grupo «Te toca» de Enviados sobra ya (`10-pendientes-abiertos.md`).
**Siguiente paso:** que Eyder vuelva a probar en `/prueba`.

---

## 2026-12-09 · Conversaciones, pedir visto bueno e iconos de Enviados
**Hecho:** panel de Conversaciones (burbuja junto a la campana): «Te toca» y «Esperando respuesta», responder ahí mismo y despachar con una palomita; marca «Te toca» en la tarjeta; «Pedir visto bueno» en una recibida ya cerrada; iconos de Enviados del mismo trazo. Migración `20261209200000_conversaciones.sql` (`mis_conversaciones`, `despachar_conversacion`, `pedir_visto_bueno`, `comment_reads.cleared_at`). Pruebas: `hilos.test.ts`, `supabase/pruebas/conversaciones.test.ts`, `e2e/conversaciones.escritorio.spec.ts`. Visto en `/prueba` a 1280 y 375 px.
**Falta de esta fase:** probar en teléfono real y contra la base real (en `localhost`, `/` usa la base real y ahí todavía no existen estas funciones: el panel sale vacío hasta publicar). El conector de Claude no tiene todavía herramienta para ver conversaciones ni pedir visto bueno.
**Decisiones tomadas:** 193 a 196. La campana y el «Te toca» de Enviados no cambian por ahora.
**Dudas para Mixel o Eyder:** si los mensajes salen de la campana (`10-pendientes-abiertos.md`).
**Siguiente paso:** que Eyder lo pruebe en `/prueba` y diga si se publica.

---

## 2026-12-09 · Ajustes del 9 dic · avisos con nombre, «En espera», notas que crecen y visto bueno desde Claude
**Hecho:** (1) el aviso siempre dice quién: `mis_avisos()` trae `actor_nombre` y la página lo usa si su lista del equipo no tiene a esa persona; (2) las notas de «Más detalles» crecen con lo escrito hasta 55 % de la pantalla; (3) lo que cerré y espera el visto bueno de quien me lo envió dice «En espera» en ámbar, sin tachar, y no se archiva; (4) el conector de Claude tiene `dar_visto_bueno` y `regresar_ficha`, y `enviar_ficha` puede pedir visto bueno. Migración `20261209180000_avisos_con_nombre_y_en_espera.sql`. Pruebas: unitarias, `pnpm db:probar` (nombre del actor, no archivar lo que espera) y `e2e/ajustes-9dic.escritorio.spec.ts`. Visto en el navegador en `/prueba?espera` a 1280 px.
**Falta de esta fase:** cómo se ven los chats que esperan respuesta: hay propuesta en un artefacto, sin construir. No se probó en teléfono real ni contra la base real.
**Decisiones tomadas:** 190 a 192. «En espera» se queda en la columna Hecho (no cambia la cuenta del día).
**Dudas para Mixel o Eyder:** cuál propuesta de chats pendientes se construye (`10-pendientes-abiertos.md`).
**Siguiente paso:** construir la opción de chats que Eyder elija.

---

## 2026-12-07 · «El servidor no responde» con datos móviles

**Hecho:** decisión 188. Con datos móviles, Safari mostró «Safari no pudo abrir la página porque el servidor no responde»: el teléfono no llegó a Vercel. En Cloudflare se cambió solo el registro `midia`, de `bc5e9cf4dfbaf311.vercel-dns-017.com` a `cname.vercel-dns.com`, sin proxy. Comprobado: el DNS de Cloudflare, 1.1.1.1 y 8.8.8.8 ya responden `76.76.21.x` / `66.33.60.x`; `/api/salud` da 200 «conectada» por esas direcciones, con certificado válido y la función en `pdx1`.

**Falta de esta fase:** que Mixel lo use unos días con datos móviles. Si vuelve a fallar, anotar la hora y si otras páginas cargaban en ese momento.

**Decisiones tomadas:** 188.

**Dudas para Mixel o Eyder:** ninguna.

**Siguiente paso:** si con la dirección clásica también falla, la siguiente opción es que la app de la pantalla de inicio abra sin red y reintente sola (service worker).

---

## 2026-12-06 · Ajustes de la tarde del 6 de diciembre

**Hecho:** `02` §27, decisiones 183 a 187. «Empezar mi día» apagada (pie y menú); Esc sin nada abierto regresa a la bienvenida; la ficha lateral se recoge al cerrar en escritorio; sin palomita en escritorio (ficha y Enviados); filtro por mi etiqueta en Enviados (`etiquetasDeEnviados` en `delegar.ts`) e icono de persona nuevo. Pruebas: `pnpm revisar` y `pnpm e2e` (`e2e/ajustes-tarde.escritorio.spec.ts`).

**Falta de esta fase:** clientes (catálogo del administrador). Está propuesto, sin construir.

**Decisiones tomadas:** 183 a 187. En teléfono la palomita se queda: ahí no hay dónde tocar fuera.

**Dudas para Mixel o Eyder:** dónde va «Cliente» y quién es administrador (`10`, B).

**Siguiente paso:** con el visto bueno de Eyder, clientes: migración (tabla, permisos, administrador), campo en la ficha y lista en Configuración.

---

## 2026-12-06 · Criterio de diseño en CLAUDE.md

**Hecho:** sección «Criterio de diseño» en `CLAUDE.md` (decisión 182). Solo documentos.

**Falta de esta fase:** nada.

**Decisiones tomadas:** la 182. También: no se agregan flechas ni menú para mover fichas en teléfono; Eyder prefirió dejarlo como está.

**Dudas para Mixel o Eyder:** ninguna.

**Siguiente paso:** las propuestas de calendario.

---

## 2026-12-06 · Arreglos del 6 de diciembre

**Hecho:** en teléfono, «Más detalles» abre el formulario completo en la tarjeta de arriba; «Archivar lo hecho» va junto al título y solo en Hecho; la fecha ya no se encima con «Mi etiqueta»; «Enviar a» dice «Nadie» (decisiones 179 a 181, `02` §26). Pruebas en `e2e/arreglos.telefono.spec.ts` y las anteriores al día.

**Falta de esta fase:** verlo en un iPhone real: el campo de fecha encimado solo pasa en Safari de iOS y en emulación no se reproduce.

**Decisiones tomadas:** 179 a 181. No se agregan flechas para cambiar de columna.

**Dudas para Mixel o Eyder:** ninguna.

**Siguiente paso:** las propuestas de calendario (se trabajan como artefactos, fuera del repo).

---

## 2026-12-06 · Notas de voz en la conversación

**Hecho:** en la conversación de lo enviado se graba y se manda una nota de voz de hasta 2 minutos, y se oye con reproducir o pausar (decisión 178, `02` §25). Migración `*_notas_de_voz.sql` (tabla `voice_notes` con RLS y las funciones `mandar_nota_de_voz` y `nota_de_voz`), con sus pruebas de permisos (`supabase/pruebas/notas-de-voz.test.ts`); reglas en `delegar.ts` (`voz.test.ts`); interfaz en `NotaDeVoz.tsx` y `HiloConversacion.tsx` (`e2e/voz.escritorio.spec.ts`, con un tono generado como micrófono).

**Falta de esta fase:** probarlo en un iPhone real (anotado en `10`).

**Decisiones tomadas:** la 178: el audio va en la base y no en Storage.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** los arreglos chicos que Eyder pidió el 6 dic (crear en teléfono, archivo, fecha encimada, «Nadie»).

---

## 2026-12-06 · Ajustes del 6 de diciembre

**Hecho:** la foto y la paleta van con la hora y no con el sistema; la bienvenida solo dice «Ver tablero»; crear en teléfono es una tarjeta arriba y la página ya no se queda desplazada; «Listo» es una palomita; la raya de la columna a la vista lleva su color; el toque es ámbar (decisiones 172 a 177, `02` §24). Pruebas: `e2e/ajustes.*.spec.ts` y las anteriores al día; `pnpm revisar` y `pnpm e2e` en verde.

**Falta de esta fase:** notas de voz en el chat (anotado en `10`). El arreglo del desplazamiento solo se probó en emulación, no en un iPhone.

**Decisiones tomadas:** 172 a 177.

**Dudas para Mixel o Eyder:** si «Empezar mi día» también se quita del pie y del menú, o solo del home; y las de las notas de voz (`10`).

**Siguiente paso:** notas de voz, cuando Eyder conteste.

---

## 2026-12-05 · Paquete 2 · Buscar en teléfono

**Hecho:** una lupa flotante abajo a la izquierda (solo teléfono) abre el buscador que ya existía, a pantalla completa y con «Cancelar» (decisión 171, `02` §23). El menú dice «Filtrar». Estilos en `pulido.css`; prueba nueva en `e2e/pulido.telefono.spec.ts`.

**Falta de esta fase:** nada.

**Decisiones tomadas:** la 171.

**Dudas para Mixel o Eyder:** ninguna.

**Siguiente paso:** lo que Eyder revise en su teléfono.

---

## 2026-12-05 · Paquete 2 · Pulido después de publicarlo

**Hecho:** lo que Eyder revisó con el paquete 2 ya en producción (`02` §23, decisiones 163 a 170), sin cambios en la base. Escritorio: columnas y fichas sin desenfoque (era la franja clara), la lista se corta con la curva de la columna, crear y su pregunta al centro, tocar otra tarjeta cambia de ficha, Enviados sin rojo y con «enviado cuándo», la fila abierta con dos niveles y los iconos arriba, y la sección Archivo en Configuración. Teléfono: columnas sin marco alineadas con el título y la siguiente asomando, icono de Enviados arriba, anillo de hoy en la foto con «Cómo vas» en el menú, y hoja corta para crear. Estilos en `pulido.css`. Pruebas: 316 unitarias y 206 en el navegador (`e2e/pulido.*.spec.ts` son las nuevas).

**Falta de esta fase:** nada de lo pedido.

**Decisiones tomadas:** las 163 a 170. El modo «archivo» del buscador se quedó en el código sin entrada (la sección Archivo lo reemplaza).

**Dudas para Mixel o Eyder:** la franja no se pudo reproducir idéntica a la captura de Eyder; hay que confirmar en su navegador que ya no sale. La hoja corta sube con el teclado usando `visualViewport`, y eso no se probó en un iPhone de verdad.

**Siguiente paso:** que Eyder lo revise en su teléfono y en su navegador; si la franja sigue, mirar su navegador y versión.

---

## 2026-12-05 · Paquete 2 · Bienvenida, foto, teléfono, Enviados y ficha

**Hecho:** todo `CAMBIOS-paquete-2.md` de un jalón, sin cambios en la base. Bienvenida al abrir (`Bienvenida.tsx`, reglas en `bienvenida.ts`), foto de fondo por día y por hora (`Fondo.tsx`, `public/fondos/`), entrada animada y estilo nuevo del tablero con fondo de columna regulable (`paquete2.css`, Configuración › Mi día), teléfono con título que cambia de columna, «+» flotante y menú con el día y «Buscar y filtrar» (`TituloColumna.tsx`), Enviados con resumen, «Te toca» y secciones por persona (`PanelEnviados.tsx`), y la ficha como panel lateral con tres datos y «Marcar como hecho» (`HojaFicha.tsx`). Pruebas: `pnpm revisar` y `pnpm e2e`; capturas en `docs/capturas/paquete-2/` (`pnpm capturas`).

**Falta de esta fase:** nada del documento. La ficha en escritorio no tiene animación al cerrar.

**Decisiones tomadas:** 154 a 162.

**Siguiente paso:** que Eyder revise el PR; se publica cuando lo pida.

## 2026-12-04 · Enviados · La fila abierta (decisión 153)

**Hecho:** la fila abierta de Enviados enseña el detalle de la ficha (notas, entrega, mi etiqueta), la conversación en su caja solo si hay mensajes o se toca el icono, e iconos que preguntan antes de actuar (toque, retirar, eliminar). Migración `enviados_con_detalle`: `enviados()` regresa `notes` y `due_on`. De paso: el conteo de «Hecho» ya no queda al centro junto al botón de archivar, y la lista de personas de Enviados va alineada a la izquierda y con fondo sólido. Pruebas: `pnpm revisar` y `pnpm e2e`.

**Falta de esta fase:** nada.

**Decisiones tomadas:** 153 (cierra C-P14).

**Siguiente paso:** lo que pida Eyder.

## 2026-12-04 · Paquete 1 · Ajustes tras la revisión de Eyder

**Hecho:** Repetir rehecho (decisión 146: frecuencia y, por mes, el día que se elija, con «pasarlo al lunes»); título de la ficha con límite de 250 y caja de hasta cinco renglones (147); el color y el icono de una etiqueta se recogen al picar fuera; icono «IA» que centellea (148); «adelantar algo», «Vas atrás» y los cortes apagados (145). `pnpm test` 294, `pnpm db:probar` 185, `pnpm e2e` en verde con las pruebas de lo apagado en `fixme`.

**Falta de esta fase:** nada. Sin publicar.

**Después, el mismo día:** Repetir pasó a lista agrupada estilo iOS; Mensual es una vez al mes con cuadrícula del 1 al 31 (decisión 150).

También: visto bueno con sección «Esperan tu visto bueno» en Enviados y porqué obligatorio al regresar (decisión 151).

Y Enviados más limpio: personas detrás de un icono y visto bueno plegado (decisión 152).

**Decisiones tomadas:** 145 a 152.

Después: la racha cuenta solo los días cerrados (decisión 149).

**Dudas para Mixel o Eyder:** cuándo pasa la racha a «solo si cumpliste tu plan» (C-P21).

**Siguiente paso:** que Eyder revise y diga «publícalo».

---

## 2026-12-04 · Paquete 1, bloque 6 · Cierre del día y cuenta

**Hecho:** punto 14. Cuenta para el día lo que hoy pasó a En revisión (`cuentaParaElDia`, y `cerrar_dia` en la base). Veredicto y racha al cerrar (`veredictoDeCierre`, `rachaAlCerrar`). Ritmo: «Vas atrás» bajo el anillo (`ritmo`) y cortes a las 12:00 y 15:00 una vez cada uno (`corteQueToca`, `avisoDeCorte`). «Plan cumplido · adelantar algo» antes de las 17:00 (`estadoDelPie`, `planAlAdelantar`, función `adelantar_dia`). Migración `20261204190733_cierre_y_cuenta.sql`. Pruebas: 284 unitarias, 185 de base, 8 e2e nuevas en `paquete-1-cierre.escritorio.spec.ts`. Capturas 34 a 37 contra el prototipo: iguales.

**Falta de esta fase:** nada del documento. Con esto el paquete 1 quedó construido completo (bloques 1 a 6), sin publicar.

**Decisiones tomadas:** 142 a 144 en `09-decisiones.md`.

**Dudas para Mixel o Eyder:** C-P18, C-P19 y C-P20 en `10-pendientes-abiertos.md`, más las de bloques anteriores (C-P6, C-P8 a C-P17).

**Siguiente paso:** que Eyder lo revise en `/prueba` y diga «publícalo»: PR de `cambio/paquete-1-bloque-1`, y al publicar comprobar las cinco migraciones nuevas en la base real con dos cuentas.

---

## 2026-12-04 · Paquete 1, bloque 5 · Configuración, archivo, buscador y atajos

**Hecho:** puntos 12 y 13. Configuración (`Configuracion.tsx`): Perfil, Etiquetas, Mi día y Atajos; en escritorio se abre desde mi inicial, en teléfono desde el menú corto (`MenuPerfil` en `Vista.tsx`). Etiquetas con nombre, color e icono (`MarcaEtiqueta.tsx`). Archivo: automático al abrir y a mano desde la caja de Hecho, con deshacer. Buscador con F o ⌘K (`Buscador.tsx`) en tablero, enviados y archivo; buscador propio en Enviados y cada enviada como tarjeta. Lista de tareas que se repiten (`ListaRepetidas.tsx`). Migración `20261204184303_configuracion_y_archivo.sql`. Pruebas: 272 unitarias, 180 de base, e2e de escritorio (12 nuevas), teléfono (2) y accesibilidad. Capturas 26 a 33 en `docs/capturas/paquete-1/` contra el prototipo a 1440×900 y 390×800: iguales salvo la sección «Pruebas» y el icono «IA», que no se construyen.

**Falta de esta fase:** nada del documento. Sin publicar.

**Decisiones tomadas:** 137 a 141 en `09-decisiones.md`.

**Dudas para Mixel o Eyder:** C-P14 (notas en el buscador de Enviados), C-P15, C-P16 y C-P17 en `10-pendientes-abiertos.md`. C-P7 quedó resuelto (buscador y tarjetas en Enviados).

**Siguiente paso:** bloque 6 (punto 14, cierre del día y cuenta).

---

## 2026-12-04 · Paquete 1, bloque 4 · Avisos con historial (punto 11)

**Hecho:** lo leído ya no desaparece de la campana. Arriba los nuevos, con punto azul (rojo si es toque), título en negrita y una línea fina entre uno y otro; el botón dice «Marcar todo como leído»; abajo, tras el rótulo «Ya leídas», hasta 20 leídos de la más reciente a la más vieja, sin punto, tenues y con su hora. Tocar una leída lleva al mismo lugar; si la ficha ya no está, «Ese pendiente ya no está en tu tablero.». El número rojo cuenta solo los nuevos y en concentración no hay historial. Base: migración `20261204182954_avisos_con_historial.sql` (`mis_avisos()` con `leido`, índice, trigger que deja 40 por persona). Código: `avisos.ts` (`separarAvisos`, `marcarLeidos`), `Campana.tsx`, `Tablero.tsx`, repositorio en memoria (lo visto baja a leído en vez de borrarse), `paquete1.css`. `/prueba` trae 3 leídas de inicio, como el prototipo.

**Cómo se comprobó:** `pnpm revisar` en 0 (250 unitarias, 170 de base, build). `pnpm e2e`: 152 pasan; 6 pruebas nuevas en `e2e/campana.escritorio.spec.ts` con los dos casos del punto 11. Capturas 24 y 25 (campana con historial y todo leído) a 1440×900 y 390×800 contra el prototipo, en `docs/capturas/paquete-1/`.

**Diferencias con el prototipo que se quedan:** el orden de los avisos normales nuevos (C-P12) y la hora de las leídas (la del aviso; el prototipo pone la hora en que lo vio por primera vez).

**Decisiones tomadas:** 136.

**Dudas para Mixel o Eyder:** C-P11, C-P12, C-P13.

**No comprobado:** la migración contra la base real y los avisos entre dos cuentas en vivo.

**Siguiente paso:** esperar el visto bueno de Eyder al bloque 4; no publicar ni empezar el bloque 5 (Configuración, archivo, buscador y atajos, puntos 12 y 13) antes.

---

## 2026-12-04 · Paquete 1 · bloque 3: Enviados y tarjetas (sin publicar)

**Hecho** (misma rama `cambio/paquete-1-bloque-1`, encima del bloque 2; puntos 7 a 10):
- Base (`*_enviados_y_tarjetas.sql`): `tasks.needs_ok`, `ok_at`, `progress_from`, `progress_from_on`; `enviar_ficha` con visto bueno; `dar_visto_bueno`, `regresar_ficha`, `eliminar_enviada`; `cambiar_avance` guarda el punto de partida; `enviados()` y `mis_avisos()` con columnas nuevas. 14 pruebas en `supabase/pruebas/enviados-y-tarjetas.test.ts`.
- Núcleo y repositorios: `darVistoBueno`, `regresarFicha`, `eliminarEnviada` (`nucleo-delegar.ts`), en memoria para `/prueba` (`/prueba?visto` trae algo esperando mi visto bueno).
- Interfaz: interruptor en `HojaFicha.tsx`; basurero, pregunta y franja de visto bueno en `PanelEnviados.tsx`; barra arrastrable con marca en `FichaTarjeta.tsx`; título a tres líneas; estilos en `paquete1.css`.
- Pruebas: `pnpm revisar` en verde (244 unitarias, 164 de base), `pnpm e2e` en verde (18 nuevas en `e2e/paquete-1-enviados.*.spec.ts`, 3 de ellas en teléfono con eventos táctiles). Capturas 16 a 23 contra el prototipo en `docs/capturas/paquete-1/`.

**Diferencias con el prototipo que se quedan:** el buscador de Enviados y las filas como tarjetas sueltas (C-P7), y la lista de avisos con «Ya leídas» (bloque 4).

**Decisiones tomadas:** 131 a 135.

**Dudas para Mixel o Eyder:** C-P6 a C-P10 en `10`.

**Siguiente paso:** esperar el visto bueno de Eyder al bloque 3; no publicar ni empezar el bloque 4 (Avisos con historial, punto 11) antes.

---

## 2026-12-04 · Paquete 1 · bloque 2: Repetir (sin publicar)

**Hecho** (misma rama `cambio/paquete-1-bloque-1`, encima del bloque 1; punto 6):
- Reglas puras en `src/lib/tablero/repetir.ts` (cuándo toca, la regla en palabras, la frase, las opciones del campo) con 32 pruebas.
- Base: `recurrences`, `task_recurrences` y `public.crear_repetida` con RLS (`*_repetir.sql`), 11 pruebas en `supabase/pruebas/repetir.test.ts`.
- Núcleo: `misRepeticiones`, `repetirFicha`, `crearRepetidas` (`nucleo.ts`); `page.tsx` crea las de hoy al abrir y el tablero al cambiar de día.
- Interfaz: `SelectorRepetir.tsx` dentro de «Más detalles», icono de repetir en la tarjeta, estilos en `paquete1.css`.
- Pruebas: `pnpm revisar` en verde (228 unitarias, 150 de base), `pnpm e2e` 129 en verde (8 nuevas en `e2e/paquete-1-repetir.escritorio.spec.ts`). Capturas 12 a 15 contra el prototipo en `docs/capturas/paquete-1/`.

**Falta de este bloque:** la lista «Ver las tareas que se repiten» (va con Configuración, bloque 5) y repetir desde el conector de Claude.

**Decisiones tomadas:** 128 a 130.

**Dudas para Mixel o Eyder:** C-P3, C-P4 y C-P5 en `10`.

**Siguiente paso:** esperar el visto bueno de Eyder al bloque 2; no publicar ni empezar el bloque 3 (Enviados y tarjetas: puntos 7 a 10) antes.

---

## 2026-12-04 · Paquete 1 · bloque 1: cuadrante fuera y ficha a dieta (sin publicar)

**Hecho** (rama `cambio/paquete-1-bloque-1`, desde `main`; puntos 15, 1, 2, 3, 4 y 5 de `REQUERIMIENTOS-paquete-1.md`):
- La ficha: Estatus arriba y todo lo demás en «Más detalles», que abre y cierra con animación (`useDespliegue.ts`). La columna se cambia desde su nombre. Ficha nueva con Título, Para y «Más detalles». «Entrega deseada».
- «Mi etiqueta»: tablas `labels` y `task_labels` con RLS (`20261204172032_mi_etiqueta.sql`), reglas en `etiquetas.ts`, campo con sugerencias en `CampoEtiqueta.tsx`. Estilos en `paquete1.css`.
- La prioridad salió de la ficha, la tarjeta, el filtro, «Empezar mi día» y el conector de Claude.
- Pruebas: `pnpm revisar` en verde (196 unitarias, 136 de base), `pnpm e2e` 121 en verde (15 nuevas en `e2e/paquete-1.escritorio.spec.ts`). Capturas contra el prototipo del paquete a 1440×900 y 390×800 en `docs/capturas/paquete-1/` (`CAPTURAS=1 pnpm exec playwright test paquete-1.capturas`; el prototipo vive fuera del repo, en `../mi-dia-paquete-1/`).

**Falta de este bloque:** nada. Las diferencias que quedan con el prototipo son de otros bloques (Repetir, «Pedir mi visto bueno») o de los datos de ejemplo.

**Decisiones tomadas:** 123 a 127.

**Dudas para Mixel o Eyder:** C-P1 y C-P2 en `10`. No se pudo probar contra Supabase real.

**Siguiente paso:** esperar el visto bueno de Eyder al bloque 1; no publicar ni empezar el bloque 2 (Repetir) antes. La rama `cambio/cuadrante` (Fase 10, commit local) y los PR 19 y 20 siguen sin publicar y no son la base.

---

## 2026-12-04 · Pantalla en blanco al abrir Mi día en el iPhone

**Hecho:**
- Síntoma: en Safari del iPhone (también desde el ícono de inicio) la página se quedaba en blanco, sobre todo con datos móviles y después de mucho tiempo sin abrirla. Le pasó también al socio de Mixel.
- Lo que no era: el servidor no estaba caído, el login y `/prueba` cargan bien en el motor de Safari, no hay fuentes ni estilos de otros sitios que bloqueen, y la recarga por versión (decisión 116) funciona. En la última hora y media de registros de Vercel no había ninguna carga de `/` fallida (Vercel gratis guarda una hora).
- Causa: la función de Vercel corría en `iad1` (Washington) y la base de Supabase está en `us-west-2` (Oregón, prefijo IPv6 `2600:1f14`). `/` hace unas seis rondas de consultas en fila y no manda nada hasta terminar; `/api/salud`, con una sola consulta, tardaba ~1 s (2.9 s en frío). Con datos móviles y el servidor frío, la pantalla en blanco duraba varios segundos.
- `vercel.json`: `regions: ["pdx1"]`. Se revisó que `vercel deploy --prebuilt` (el de GitHub Actions) toma `regions` de `vercel.json`.
- `src/app/loading.tsx`: «Mi día · Cargando…» con el cielo de la hora en cuanto llega la visita. Safari no pinta una página a medio cargar con poco texto (video de WebKit con `/prueba` retrasada 4 s: sin el sol, blanco; con el sol, la tarjeta al segundo). El sol es un SVG en línea para no esperar otra descarga.
- `pnpm lint` (sin `.claude/worktrees`, que no está en el repo), `typecheck`, `test`, `db:probar` y `build` en verde.

**Falta:** al publicar, comprobar que `x-vercel-id` diga `pdx1` y que `/api/salud` baje de ~1 s; que Mixel lo abra con datos móviles.
**Decisiones tomadas:** 118.

---

## 2026-12-02 · Ícono para la pantalla de inicio (iPhone y Android)

**Hecho:**
- `public/apple-touch-icon.png` (180) y `<link rel="apple-touch-icon">` + nombre «Mi día» en `src/app/layout.tsx`.
- `src/app/manifest.ts` → `/manifest.webmanifest` con `standalone` e íconos de 192 y 512 (`public/`). Es ruta pública en el proxy (el navegador lo pide sin cookies); prueba en `proxy.test.ts`.
- Los íconos salen del JPEG de 1080 que mandó Eyder por WhatsApp, con las esquinas negras rellenadas del color de fondo. Original de 1024 en `design/icono-app-1024.png`.

**Falta:** que Eyder lo agregue a su iPhone ya publicado. Si manda los PNG originales como documento, cambiar los de `public/`.
**Decisiones tomadas:** 117.

---

## 2026-12-02 · «No se pudo guardar» después de publicar (versión nueva)

**Hecho:**
- Causa: cada publicación cambia los ids de las acciones de servidor. La pestaña de Eyder, abierta antes de publicar el conector, llamaba a acciones que ya no existían: 14 «Failed to find Server Action… older or newer deployment» en los registros de Vercel, entre las 10:05 y las 10:11.
- El tablero tomaba ese error como falla de red. Recargar también fallaba, así que se quedaba lo de la pantalla: parecía guardado y no lo estaba. El plan gratis de Vercel no trae Skew Protection (es de Pro).
- `src/lib/tablero/version.ts` + `conVersion` en los tres repositorios del servidor: si la página quedó vieja, el tablero avisa que tu último cambio no se guardó y recarga. Mientras tanto no salen otros avisos.
- `/api/version` (el commit, desde `next.config.ts`): al volver a la pestaña y cada 5 minutos, si ya hay otra versión y no estás a la mitad de algo, la página se recarga sola.
- Pruebas: `version.test.ts`. `pnpm revisar` en verde.

- Al publicarlo, la prueba e2e «Mayús + flechas la mueve» falló dos veces en GitHub: una carrera que ya existía en `HojaFicha`. El «close» del diálogo llega en otra tarea, después de que el foco regresa a la ficha. Si en ese hueco llegaba Mayús + →, la ficha se movía a Hoy y luego el guardado de la hoja (con la columna de antes) la regresaba a Por hacer. Ahora la hoja se cierra y guarda en `cerrar()`, en el momento; el «close» de después ya no hace nada. Esa prueba pasó 20 de 20; antes fallaba 1 de cada 10 con este cambio.

**Falta:** comprobarlo con una publicación real: con una pestaña abierta desde antes, cambiar algo después de publicar.
**Decisiones tomadas:** 116.
**Siguiente paso:** si alguien vuelve a ver «No se pudo guardar», buscar en los registros de Vercel (Logs) si es «Failed to find Server Action» o un error de la base.

## 2026-12-02 · Conector de Mi día para Claude (MCP)

**Hecho:**
- `/api/mcp`: el conector MCP (SDK oficial 1.32.2, HTTP sin estado, solo POST) con 15 herramientas: ver tablero, ficha, enviados, avisos y equipo; crear, editar, mover, estatus, avance, enviar, retirar, comentar, dar toque y eliminar. Eliminar va marcada como destructiva para que Claude confirme antes.
- La lógica del tablero se pasó a `nucleo.ts` y `nucleo-delegar.ts`. Las acciones de la página ahora solo toman la sesión de la cookie y llaman al núcleo; el conector llama al mismo núcleo con el token de quien conectó.
- Permisos con el servidor OAuth 2.1 de Supabase: `/.well-known/oauth-protected-resource/api/mcp` y la pantalla «Permitir» en `/oauth/consent` (+ `/oauth/decision`). Si no hay sesión, el login regresa a esa pantalla (`?siguiente=`, solo rutas `/oauth/`).
- El token se revisa en `src/lib/mcp/token.ts`: firma ES256, emisor, vencimiento y correo de intralabs.ai. La RLS aplica con ese mismo token.
- Pruebas: `herramientas.test.ts` (el cliente MCP real contra un tablero en memoria), `recurso.test.ts`, `siguiente.test.ts` y rutas públicas del proxy. `pnpm revisar` en verde.
- Guía para el equipo: `docs/conector-claude.md`.

**Después de publicar (2 dic):** OAuth Server y registro automático prendidos en Supabase. Mixel lo conectó en su Claude, y `ver_tablero`, `ver_equipo` y `ver_avisos` leyeron su tablero real. La guía se le mandó a Eyder.
**Decisiones tomadas:** 115.
**Siguiente paso:** si se pide empezar y cerrar el día desde Claude, va primero en el núcleo.

## 2026-12-02 · Despliegue · dirección nueva: midia.intralabs.ai

**Hecho:**
- Vercel: `midia.intralabs.ai` agregado al proyecto `mi-dia` (Production), con el certificado ya emitido.
- Cloudflare: un solo registro nuevo, CNAME `midia` → `bc5e9cf4dfbaf311.vercel-dns-017.com`, *DNS only*. No se tocó ningún otro registro de `intralabs.ai`.
- Supabase: Site URL `https://midia.intralabs.ai`, y la dirección nueva sumada a Redirect URLs. Se dejaron la vieja y localhost.
- `https://midia.intralabs.ai/api/salud` → 200 con la base conectada. Mixel entró con Google en `midia.intralabs.ai` y llegó a su tablero. La dirección vieja sigue respondiendo 200.

**Falta:** nada.
**Decisiones tomadas:** 114.
**Siguiente paso:** compartir `https://midia.intralabs.ai` con el equipo.

## 2026-12-02 · Despliegue · repo público para que se publique lo de Eyder

**Hecho:**
- Los PR #12 y #13 de Eyder no llegaban a producción. Vercel marcó sus despliegues como *Blocked* («the commit author did not have contributing access»), y la Action se quedó en «Building...» más de 20 minutos.
- Mixel decidió hacer público el repo, como `dashboard-partners`, donde sí se publica lo que sube David (decisión 113). Antes se revisó todo el historial: no hay secretos.
- Al volver a correr el job «publicar», Vercel publicó #13 (que incluye #12) en ~20 s: *Ready* y *Current*. En producción, Enviados ya carga sin «No se pudo cargar lo que enviaste».
- El paso «Publicar en producción» ahora tiene `timeout-minutes: 10`, para que un bloqueo falle en vez de colgarse 6 h.

**Falta:** confirmar con el próximo merge de Eyder que se publique solo. La publicación del 2 dic la volvió a lanzar Mixel.
**Decisiones tomadas:** 113.
**Dudas para Mixel o Eyder:** ninguna.
**Siguiente paso:** si el próximo despliegue de Eyder sale *Blocked*, revisar `docs/despliegue.md`.

---

## 2026-12-02 · Fase 8 · calidad

**Hecho:**
- **Accesibilidad revisada sola en cada PR** (decisión 108): axe-core (WCAG 2.1 A y AA) en el tablero, la hoja, crear, filtros, Enviados, la campana, empezar y cerrar el día; en claro, oscuro, de noche, compacto y en concentración; en escritorio y teléfono (`e2e/accesibilidad.*.spec.ts`). Encontró un error: los anillos Hoy y Enviados tenían un nombre que no incluía lo visible. Ahora se llaman «0/4 Hoy» y «1/6 Enviados», y el detalle va como descripción.
- **Recorrido solo con teclado** (`e2e/teclado.escritorio.spec.ts`): orden del Tab, abrir y cerrar fichas con el foco de regreso, mover con Mayús + flechas, palomita y «Deshacer», N y «+», concentración, empezar el día con Espacio y Enter, y la campana.
- **Sin conexión no se pierde nada** (decisión 107; `src/lib/tablero/sin-conexion.ts`): el cambio sin red espera en orden y se guarda solo al volver; arriba sale «Sin conexión…»; cerrar la página con algo pendiente pide confirmación; al volver la red se relee el tablero. Antes, el cambio se quedaba en pantalla sin guardarse y se perdía al recargar.
- **Estados vacíos**: textos de cada columna, «Nada con este filtro.», pie «Sin pendientes», Enviados y campana vacíos, sin abrir «Empezar mi día» (`e2e/sin-conexion.escritorio.spec.ts`).
- **Vidrio en el teléfono** medido en emulación (decisión 109): con y sin desenfoque da lo mismo (56 y 57 cuadros por segundo con CPU 4× más lenta). Se queda igual.
- **Revisión de diseño contra `06` por un subagente con contexto limpio.** Encontró el tablero casi idéntico al prototipo (0 a 0.6 % de diferencia en las capturas de la Fase 6). Se corrigió:
  - foco visible en Enviados y en el botón del día;
  - entre 760 y 1200 px, el tablero ya no pasa por debajo de los anillos;
  - el teléfono acostado usa el diseño de teléfono y deja desplazar (decisión 110);
  - contraste de los globos con número en oscuro y del número del avance;
  - «Nuevo» se hunde como los demás botones;
  - la tira de anillos cabe a 320 px;
  - el dato de ejemplo del día cerrado.
  Lo que solo difiere de `06` pero así es el prototipo se dejó igual y se pregunta a Eyder (decisión 111, `10` B14).
- No queda nada de «Solo para probar», «Simulaciones» ni «Restablecer ejemplo» en `src/`.

**Comprobado:** `pnpm revisar` (153 pruebas de reglas y 119 de la base) y `pnpm e2e` (106 pruebas). Capturas de la Fase 6 retomadas: siguen iguales al prototipo.

**Falta de esta fase (necesita personas o equipos reales):**
- Un recorrido con VoiceOver o TalkBack.
- El vidrio y el arrastre con el dedo en un Android de gama media.
- Cortar la red de verdad en un teléfono.
- Dos cuentas reales a la vez (Fases 4 y 5).
- El criterio de terminado: que el equipo de intra lo use una semana sin perder datos.

**Decisiones tomadas:** 107 a 111.

**Dudas para Mixel o Eyder:** B14 (diferencias entre `06` y el prototipo).

**Siguiente paso:** que el equipo lo use. Lo de «Falta de esta fase» lo prueban Mixel o Eyder.

---

## 2026-12-01 · Fase 6 · el día

**Hecho:** el ritual del día del prototipo, con la base real (decisiones 100 a 106).
- **Base** (`supabase/migrations/20261202020608_el_dia.sql`): `empezar_dia` (lo elegido de Recibidos o Por hacer brinca al final de Hoy; lo que estaba en Hoy y no se eligió regresa arriba de Por hacer; guarda el plan), `posponer_dia` («ya se abrió solo hoy») y `cerrar_dia` (desde las 17:00 locales; cada ficha queda hecha, avanzada, «Mañana» o «Después»; guarda planeadas, cerradas y fuera del plan). Un trigger registra en `activity_days` el día en que se termina algo.
- **Reglas** (`src/lib/tablero/dia.ts`): número objetivo, puntaje y motivo de cada candidato, propuesta y premarcadas, resumen, botón, cómo cuenta el día, anillo, pie (los cinco estados), consejos, racha por días hábiles (puntitos de lunes a viernes, roja con 5), celebraciones y la campana en concentración.
- **Anillos** a la derecha (en el teléfono, una tira arriba): Hoy (abre la concentración), Racha y Enviados (abre el seguimiento, con punto de novedades). Brincan al cambiar su número.
- **Empezar mi día**: se abre solo la primera vez del día si hay pendientes; amanecer arriba; «Ya traes en Hoy» (por puntaje), «Te sugiero agregar», «Ver los otros N», aviso con más de 5, «Elige al menos uno»; aviso «Plan listo: 4 para hoy · 1 regresó a Por hacer».
- **Cerrar mi día** (desde las 17:00 y con el día empezado): anochecer, «Así te fue hoy, Eyder», marcador «2 de 4 de tu plan · y 1 más fuera del plan», Mañana o Después, hasta 3 consejos; confeti grande si se cumplió todo; «Día cerrado. Descansa.».
- **Pie**: el botón del día va junto al reloj, dentro de `.daypill`; antes de las 17:00 con el día empezado se recoge y el reloj queda solo.
- **Plan en el tablero**: la marca «Hoy» en las del plan que no están en la columna Hoy y el filtro «Mi plan de hoy».
- **Celebraciones**: plan cumplido (terminando o subiendo un avance), tablero limpio y racha de 5, con confeti grande; terminar algo o avanzar cuenta para la racha al instante.
- **Concentración**: solo la columna Hoy, centrada; la campana deja pasar solo los toques y dice cuántos avisos esperan; se sale con el anillo, Esc o «Salir de concentración».
- En el teléfono, Enviados ya no está en el encabezado: lo abre su anillo (decisión 103).

**Comprobado:**
- `pnpm test`: 153 pruebas; `src/lib/tablero/dia.test.ts` (24) cubre los casos de las secciones 8 a 13 de `02`.
- `pnpm db:probar`: 119 pruebas; `supabase/pruebas/el-dia.test.ts` cubre empezar, «Ahora no», cerrar a las 16:59 y 17:00 en la zona del usuario, los resultados de cada ficha, la racha y los permisos.
- `pnpm e2e`: 73 pruebas. Las 14 nuevas (`e2e/el-dia.*.spec.ts`) cubren que se abra solo una vez, empezar (desmarcar, marcar de Recibidos, aviso), más de 5 y cero, la marca «Hoy» y «Mi plan de hoy», plan cumplido con confeti, 16:59 y 17:00 con reloj simulado, día sin empezar a las 20:00, cerrar y «Seguir trabajando», concentración con la campana y Esc, racha y Enviados; en el teléfono, la tira, la ventana desde abajo y la concentración.
- `pnpm revisar` pasa.

**Capturas** (`pnpm capturas`, en `docs/capturas/fase-6/`, JPEG): tablero con anillos (claro y oscuro), empezar a las 9:00, cerrar a las 18:00 y concentración, a 1280 y 390 px, junto al prototipo. Coinciden.

Diferencias esperadas:
- En «Cerrar mi día» la lista va en el orden del tablero (decisión 102).
- El prototipo tiene el menú «···» de simulaciones en el encabezado; no se porta (decisión 91).

**Falta de esta fase:** con la base real, ver un día completo (empezar en la mañana y cerrar después de las 17:00) con una cuenta real.

**Decisiones tomadas:** 100 a 106.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** publicar esta fase y empezar la Fase 8 · Calidad.

---

## 2026-12-01 · Fase 7 · cielo, reloj y pulido

**Hecho:** el tablero ya cambia con la hora del usuario, como el prototipo (decisiones 87 a 91). Todo lo nuevo está en `src/components/cielo/` y `src/lib/cielo/`; en el tablero solo se montan el cielo y el reloj y se dispara el confeti.
- **Cielo por hora:** `src/lib/cielo/cielo.ts` lee `design/sky.json` y calcula las cuatro variables. `design/tokens.css` ya pintaba el degradado y lo cambia en 1.2 s. De 19:00 a 6:00 pone `data-night` y entra la paleta nocturna. Se quitó el cielo fijo de `tablero.css` (decisión 81).
- **Sin parpadeo de noche:** `/` escribe el cielo de la hora con un script en línea antes de pintar (decisión 88).
- **Reloj del día** en el centro del pie: sol con resplandor que respira; de noche, luna que se mece, tres estrellitas y el arco se detiene antes de la luna. Al cargar, el sol recorre el arco en 1.5 s. La hora y su texto para lector de pantalla («Son las 9:00 a.m. Va el 23% del día.») salen de la zona del usuario. El aviso inferior subió a 96 px.
- **Cielo vivo:** 3 nubes, un pájaro de día y una estrella fugaz de noche cada 35 a 90 s, y 20 estrellas al azar. Se pausa al arrastrar, con la pestaña oculta y con movimiento reducido.
- **Confeti:** el chico sale de la palomita o de donde cae la ficha arrastrada. El grande sale si ya no queda ningún pendiente, con «Todo hecho. Tablero limpio.». Hay vibración en el teléfono.
- **Ilustraciones** de amanecer y anochecer, con sus animaciones, listas para los diálogos de la Fase 6; mientras, en `/prueba/escenas` (decisión 89).
- **Movimiento reducido:** nada se anima: ni el cielo, ni el reloj, ni las escenas, ni el confeti, ni el pájaro.
- **Animaciones de `07`:** se revisaron una por una. Las de Tablero y Botones de lo que hoy está en pantalla ya venían de la Fase 2; las demás llegan con su elemento (ver backlog).

**Comprobado:**
- `pnpm test`: 129 pruebas (con las de las Fases 3 a 5). `src/lib/cielo/cielo.test.ts` cubre día y noche (5:59, 6:00, 18:59, 19:00, 22:00), filas de `sky.json`, el reloj y el script, y compara minuto a minuto, de 6:00 a 19:00, con la cuenta y la tabla del prototipo.
- `pnpm e2e`: 59 pruebas (con las de las Fases 3 a 5). Las 11 nuevas (`e2e/cielo.spec.ts`) cubren 9:00, 18:30 y 22:00; el paso a noche a las 19:00 sin recargar; el sol que termina en su lugar; el pájaro y la estrella fugaz; el confeti chico y el grande con «Tablero limpio»; y, con movimiento reducido, `document.getAnimations()` vacío, sin confeti ni pájaro, también en las escenas.
- Script antes de pintar: con el script puesto en una página de prueba (de noche, hora real), `data-night` ya estaba antes de montarse el tablero y no hubo avisos de hidratación.
- `pnpm revisar` pasa encima de las Fases 3 a 5 (también `pnpm db:probar`, 110 pruebas).
- La prueba de teléfono «una columna a la vez» (Fase 2) medía la columna Hoy en cuanto cambiaba la pestaña activa, a medio desplazamiento suave, y pasaba o fallaba por unas decenas de milisegundos. Con el reloj del pie empezó a fallar siempre en la suite completa. Se midió que el desplazamiento tarda lo mismo con y sin la Fase 7 (≈ 530 ms) y termina en su lugar. La prueba ahora espera a que la columna llegue antes de medirla.

**Capturas** (`pnpm capturas`, en `docs/capturas/fase-7/`, JPEG, retomadas con las Fases 3 a 5 en el tablero): tablero y prototipo a las 9:00, 13:00, 17:30, 18:30 y 22:00, a 1280 y 390 px, claro y oscuro, más las dos escenas. Coinciden el cielo de cada hora (amanecer pálido, azul de mediodía, hora dorada, atardecer que baja más, noche), la paleta nocturna, el reloj (sol, color, arco, luna, hora) y las escenas.

Diferencias esperadas:
- El reloj queda solo al centro: en el prototipo lo acompaña «Empezar mi día» o «Cerrar mi día» (Fase 6).
- Las estrellas y las nubes caen en otro lugar, porque son al azar o dependen del momento de la animación.
- Lo que ya se anotó en la Fase 2: Enviados, filtros, anillos, «De Ana», «Urge» y avance.

**Falta de esta fase:** nada. Ver en un teléfono real cómo se sienten el cielo vivo y el confeti queda para la Fase 8 (pendiente D, «Suavidad de las animaciones»).

**Decisiones tomadas:** 87 a 91. Además, el texto para lector de pantalla del reloj no repite el punto de «a.m.» (el prototipo decía «a.m..»).

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** la Fase 6 pone las escenas en sus diálogos, el botón del día y su raya dentro de `.daypill`, y llama `celebrar(true)` en plan cumplido, racha de 5 y cierre con todo cumplido (backlog, Fase 7, «Para la Fase 6»).

---

## 2026-12-01 · Fase 5 · campana

**Hecho:**
- **Los seis avisos de `04`** (`nudge`, `done`, `new`, `comment`, `reply`, `status`). Los crea la base con triggers, por la operación que los origina (decisión 97):
  - Enviar → «Ana te envió un pendiente».
  - Moverla a otra columna → «Ana pasó un pendiente tuyo a Hoy».
  - Pasarla a Hecho → «Diego terminó un pendiente tuyo».
  - Mensajes → «comentó en» / «respondió en», con el mensaje.
  - Toque → «Diego te dio un toque: esto urge».
  - Retirar borra los avisos de ese pendiente.
  - Ni el avance ni el estatus de texto suenan.
- **Sin duplicados:** un solo `status`/`done` y un solo `comment`/`reply` vivo por pendiente.
- **La campana** en el encabezado: globo con el número, rojo si hay un toque. Orden: rojos, verdes y lo demás (lo más nuevo arriba, decisión 98). Con avatar o icono, título y segunda línea.
- **Cada aviso lleva a su lugar:**
  - Toque, nuevo y comentario abren la ficha.
  - Terminado abre Enviados en «Hechos» con esa persona.
  - «Pasó a…» abre Enviados en «Abiertos».
  - Respuesta abre Enviados con la conversación a la vista.
- **Visto** (`04`, «Cuándo se da por visto»): el toque y «nuevo», al abrir la ficha (y «nuevo» también al moverla); los mensajes, al abrir la conversación; `status` y `done`, al abrir Enviados.
- **«Marcar todo como visto»**: si no queda nada, dice «Estás al día. Nada nuevo.».
- **Tiempo real:** `notifications` está en la publicación de Realtime. Al remitente esto también le refresca Enviados cuando el otro mueve lo que le mandó.
- **Corregido de paso:** cuando alguien dado de alta entra por primera vez, el cambio de su id no hace sonar «te envió un pendiente» otra vez (decisión 99).

**Comprobado:**
- `pnpm test`: 109 pruebas, 5 nuevas de orden, textos y destinos (`avisos.test.ts`).
- `pnpm db:probar`: 110 pruebas. La nueva, `supabase/pruebas/campana.test.ts`, cubre:
  - Los casos de `04`: toque, terminado, «pasó a Hoy», nada en Recibidos y «marcar todo».
  - Reemplazos sin duplicados.
  - Mover da por visto, y retirar borra.
  - Avance y estatus sin aviso.
  - Que nadie ve, marca ni crea avisos ajenos.
  - La publicación de tiempo real.
  - La carga de ejemplo de la Fase 1 ahora borra los avisos que generan los triggers y deja los del prototipo.
- `pnpm e2e`: 48 pruebas, 6 nuevas de la campana.
- `pnpm revisar` pasa.

**Capturas** (`pnpm capturas`, en `docs/capturas/fase-5/`): la campana abierta a 1280 y 390 px, en claro y oscuro. Coinciden con el prototipo salvo el orden dentro de «lo demás» (decisión 98).

**Falta de esta fase:** el modo concentración (solo cuentan los toques), que es de la Fase 6. Con la base real, falta comprobar que los avisos llegan en vivo entre dos cuentas reales, igual que en la Fase 4.

**Decisiones tomadas:** 97 a 99.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** la Fase 6 · El día. El filtro «Mi plan de hoy» y la marca «Hoy» ya tienen su lugar, y la campana tiene que filtrar en concentración.

---

## 2026-12-01 · Fase 4 · delegar

**Hecho** (sobre la rama de la Fase 3; decisión 96):
- **Enviar.** En una ficha propia, «Más detalles» tiene «Enviar a» («Para» al crear). Al elegir a alguien, el botón dice «Enviar» y se oculta «Estado». La ficha deja mi tablero y llega arriba del Recibidos del otro, nueva y «De Eyder». Sale «Enviado a Ana Ríos» con «Ver», que abre Enviados filtrado a esa persona. Si estaba en mi plan, sale del plan. Una ficha recibida no se puede reenviar.
- **Recibidos.** La ficha muestra «De Diego»; fuera de Recibidos, las iniciales. Al abrirla dice «De Diego Lara · hace 2 días» bajo la columna; deja de ser nueva y el toque queda visto.
- **Enviados** (panel desde la derecha; en teléfono, desde abajo):
  - Encabezado «6 enviados · 1 hecho · 2 sin acomodar».
  - Personas con selección múltiple, y «Abiertos» por defecto, «Hechos» y «Todos».
  - Un bloque por persona con «0 de 2 hechos».
  - Cada fila con «Enviado hace 3 días · sigue sin acomodar» (en rojo con 2 días o más), último estatus, barra de avance, estatus a la derecha y globo de mensajes.
  - «Cambió» en lo que se movió desde la última vez.
- **Conversación** dentro de la ficha recibida y en cada fila de Enviados:
  - Muestra unos mensajes de alto y se abre completa con el botón de expandir.
  - Se cuentan los no leídos por persona, y al abrirla se marca leída. Los propios nunca cuentan.
  - Enter manda el mensaje sin cerrar la hoja.
- **Retirar** mientras siga en Recibidos del otro: vuelve arriba de mi Por hacer, sin remitente. Sale el aviso «Regresó a tu Por hacer».
- **El toque:**
  - «Dar un toque: esto urge», uno por día; después dice «Toque enviado hoy». No se puede en Hecho.
  - Deja la línea «Diste un toque: esto urge · hoy 9:46 a.m.», que no cuenta como mensaje.
  - El otro ve «Urge» en rojo y la franja «Diego te dio un toque: esto urge.». «Urge» se apaga al cambiar de columna.
  - En Enviados, la fila dice «· Toque hoy».
- **Tiempo real** con Supabase Realtime (decisión 93): lo que llega a Recibidos, los mensajes y los toques entran sin recargar.
- **Base:** migración `20261202013353_delegar.sql` (decisiones 92 y 94). CSS en `fase4.css`.

**Comprobado:**
- `pnpm test`: 104 pruebas. Las nuevas, en `delegar.test.ts`, cubren las notas de estado, el encabezado, los grupos y filtros, los no leídos, un toque por día y el repositorio en memoria.
- `pnpm db:probar`: 98 pruebas. La nueva, `supabase/pruebas/delegar.test.ts`, usa tres cuentas simuladas y comprueba los casos de las secciones 3, 4 y 5 de `02`:
  - Eyder envía a David y la ficha llega primera a Recibidos.
  - David la pasa a Hoy: Eyder ve «Hoy» y ya no puede retirarla.
  - Retirar en Recibidos funciona.
  - Una ficha recibida no se reenvía, ni se manda fuera del equipo.
  - Hay un sin leer, y al marcar leído baja a 0.
  - Un tercero no lee ni escribe la conversación.
  - Dos toques el mismo día dan uno solo; ayer y hoy, sí.
  - Al abrirla, «Urge» sigue; al moverla, se apaga.
  - No hay toque en Hecho ni toques escritos a mano.
  - Las tablas están en la publicación de tiempo real.
- `pnpm e2e`: 42 pruebas, 10 nuevas: recibida con «Urge» y no leído, moverla apaga «Urge», escribir con Enter, enviar con «Ver», crear con «Para», Enviados con sus filtros y «Cambió», conversación y toque desde Enviados, retirar, conversación completa y Enviados en el teléfono.
- `pnpm revisar` pasa.

**Capturas** (`pnpm capturas`, en `docs/capturas/fase-4/`), a las 10:00 del martes 1 dic, a 1280 y 390 px: el panel de Enviados, una fila abierta con su conversación y la hoja de la ficha recibida con «Urge». Coinciden con el prototipo.

**Falta de esta fase:** la prueba con **dos cuentas reales en dos navegadores**, que pide el backlog. Necesita a alguien del equipo con su cuenta, por ejemplo Mixel y Eyder. Con la base real, falta comprobar que Realtime entrega los cambios (en PGlite no hay Realtime).

**Decisiones tomadas:** 92 a 96. Su número depende del orden en que se publiquen las Fases 3 y 7, que usaron las dos los números 82 a 86. Al fusionar, la segunda tiene que renumerar.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** publicar en orden: Fase 3 (#6), Fase 7 (#5), Fase 4 (este PR). Luego la Fase 5 (campana): los avisos `status`, `done`, `new`, `comment`, `reply` y `nudge` salen de estas mismas operaciones.

---

## 2026-12-01 · Fase 3 · estatus, avance, filtros y vistas

**Hecho:**
- **Último estatus con historial** (sección 6 de `02`). La hoja muestra «Último estatus» con su hora y el campo «Actualizar estatus»; sin estatus, un solo campo «Estatus». Enter guarda y cierra. El historial va en «Más detalles», con columna y hora por línea, y se pide al abrir la ficha. En el tablero, la ficha muestra el estatus con la flecha, solo en la vista expandida.
- **Avance** (sección 7). «Agregar avance (%)» va en «Más detalles»; la barra queda arriba, con «Quitar». Con el dedo o el ratón sube de uno en uno y al soltar se acomoda al múltiplo de 5; con teclado va de 5 en 5. La ficha lleva la barra verde delgada con su luz (fuera de Hecho). Llegar a 100% la manda arriba de Hecho con «Deshacer»; si solo cambió el avance, sale «Avance: 55%».
- **Búsqueda y filtros** (sección 14). «Buscar» ignora acentos y mayúsculas y busca en título, notas, etiqueta y remitente. La hoja «Filtros» tiene Enviado por (las personas reales del equipo y «Propios»), Fecha, Etiqueta y Prioridad. Cada valor se vuelve pastilla; se muestran «N de M», el conteo «n/m» por columna, «Nada con este filtro.» y «Limpiar». Lo nuevo hereda los filtros; si aun así se oculta, sale «Agregado, pero el filtro lo oculta» con «Ver todo». En el teléfono, el botón va en el encabezado con un punto, y la barra solo aparece mientras hay algo filtrado.
- **Vista expandida y compacta** (sección 15): el icono va junto a «Nuevo» en escritorio y en el menú «···» del teléfono. Se guarda en `users.view`; al alternar, cada ficha anima su alto.
- **Base:** migración `20261202011359_estatus_y_avance.sql`, con `cambiar_estatus` y `cambiar_avance` (decisión 83) y la política de `activity_days`.
- **CSS:** todo lo nuevo va en `src/components/tablero/fase3.css`. De `tablero.css` solo cambiaron las dos líneas de la cuadrícula, para agregar la fila `filters`.
- **Pruebas y capturas en archivos aparte**, para no chocar con la Fase 7: `e2e/estatus-y-filtros.*.spec.ts` y `e2e/fase-3.capturas.spec.ts`. Esta última solo corre con `pnpm capturas`.

**Comprobado:**
- `pnpm test`: 94 pruebas. Incluye todos los casos de las secciones 6, 7 y 14 (`src/lib/tablero/reglas.test.ts`), el formato de hora del historial y el repositorio en memoria.
- `pnpm db:probar`: 82 pruebas. La nueva, `supabase/pruebas/estatus-y-avance.test.ts`, comprueba en PGlite:
  - A → B deja historial A, B; vacío o igual no cambia nada.
  - 40 → 55 pone `progress_on` = hoy y registra el día; 55 → 40, no.
  - 37 y 105 fallan; 0% no cuenta y 5% sí.
  - Otra persona no cambia estatus ni avance, ni lee el historial; sin sesión no se pueden llamar las funciones.
  - Cada quien cambia solo su vista.
- `pnpm e2e`: 32 pruebas, 12 de ellas nuevas, en Chrome a 1280 px y a 390 px. Cubren estatus A → B con historial, el historial que ya traía la ficha, 37 → 35 y 38 → 40, teclado, «Quitar», 100% → Hecho y Deshacer, Ventas + Marketing, Ventas + Alta, pastillas, «N de M», Limpiar, buscar «facturacion», notas y remitente, heredar el filtro y «Ver todo», Mayús + flechas con filtro, vista compacta, y en teléfono la hoja de filtros, las pastillas y el menú «···».
- `pnpm revisar` pasa.

**Capturas** (`pnpm capturas`, en `docs/capturas/fase-3/`): tablero y prototipo a las 10:00 del martes 1 dic, a 1280 y 390 px. Las de vista expandida van en claro y oscuro; las de compacta, filtro Ventas, hoja de filtros, hoja con estatus e historial y hoja con avance, en claro. Coinciden la barra de filtros, las pastillas y el conteo, el estatus en la ficha, la barra de avance, la vista compacta, la hoja con «Último estatus» y el historial, y la hoja de filtros.

Diferencias:
- Por decisión: en el filtro Fecha falta «Mi plan de hoy» (Fase 6) y en escritorio no hay menú «···» (decisión 85).
- De otras fases: Enviados, campana, anillos, «Para» en la hoja, «Urge», mensajes y el pie con reloj.

**Falta de esta fase:** nada. En producción falta comprobarlo con la sesión de Mixel: estatus, avance, filtros y que la vista se conserve al recargar. En `/prueba` la vista vive en memoria; que se guarde se probó en PGlite.

**Decisiones tomadas:** 82 a 86. La 82 (el 0% no cuenta como avanzar) la eligió Mixel. Con Esc, el navegador borra el campo «Buscar» de la hoja de filtros, igual que en el prototipo.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** la Fase 4 · Delegar.
- «Enviado por» y la búsqueda por remitente ya funcionan con `sentBy` y las personas del equipo (`page.tsx` las carga).
- La ficha ya muestra «De Ana» en Recibidos; faltan las iniciales del remitente fuera de Recibidos, «Urge» y los mensajes.
- La vista compacta ya oculta lo que no pide actuar: `.urge` y `.cmt.unread` ya están en la regla de `fase3.css`.

---

## 2026-12-01 · Fase 2 · el tablero

**Hecho:** `/` ya es el tablero real detrás del login y reemplaza al prototipo (decisiones 76 a 81). Se quitaron el rewrite, `scripts/copiar-prototipo.mjs` y `public/prototipo/`; `prototype/index.html` sigue intacto.
- Cinco columnas con su conteo; Recibidos se oculta vacía. Cada ficha lleva palomita, título, etiqueta, fecha («Venció ayer» en rojo) y «Alta».
- Mover: con ratón (más de 4 px), con el dedo (mantener 220 ms) y con Mayús + flechas. Mientras arrastras: ficha flotante, hueco, las demás se recorren y el tablero se desplaza solo cerca de los bordes. Esc cancela. Recibidos no acepta fichas.
- Palomita y regresar, «+» de cada columna, «Nuevo» (también con N), la hoja con «Más detalles», eliminar, y aviso inferior con «Deshacer» de 5 s.
- Teléfono: una columna a la vez, el selector arriba y la hoja que sale desde abajo.
- Animaciones de `07` (Tablero), con `prefers-reduced-motion` respetado. El CSS está portado del prototipo, sin Tailwind (`src/components/tablero/tablero.css`).
- **Guardado:** acciones de servidor con la sesión del usuario y la RLS de la Fase 1. Las fechas las pone el servidor con las mismas reglas puras que usa la pantalla (decisión 77). Deshacer reescribe las fichas tal como estaban y eliminar se aplaza hasta que se va el aviso (decisión 78).
- `/prueba`: el tablero con los datos de ejemplo del prototipo en memoria, solo en desarrollo (decisión 79).

**Comprobado:**
- `pnpm test`: 65 pruebas. Incluye los casos de las secciones 1 y 2 de `02` (`src/lib/tablero/reglas.test.ts`), además de validación, fechas y rutas.
- `pnpm db:probar`: 68 pruebas. La nueva, `supabase/pruebas/tablero.test.ts`, hace en PGlite las mismas escrituras que las acciones, columna por columna, como usuario autenticado: crear, mover a Hecho, deshacer y borrar pasan la RLS; otra persona no ve, no mueve ni borra; no se crea en Recibidos ni se cambia de dueño.
- `pnpm e2e`: 20 pruebas en Chrome, a 1280 px y a 390 px con toque emulado: arrastre con ratón entre columnas y dentro de una, Recibidos que no acepta, Esc, teclado, «+» (Enter, Esc, salir del campo, vacío), «Nuevo», hoja, eliminar, deshacer, aviso que se va a los 5 s, mantener presionado y arrastrar, deslizar sin levantar, y arrastrar al borde para cambiar de columna.
- `pnpm revisar` pasa.

**Capturas** (`pnpm capturas`, en `docs/capturas/fase-2/`): tablero y prototipo a las 10:00 del martes 1 dic, a 1280 y 390 px, claro y oscuro. Coinciden el encabezado, el vidrio, las columnas, las fichas, la fila de datos, el selector del teléfono y el cielo de la mañana.

Diferencias, todas de otras fases:
- Enviados, vista, campana y «···» (Fases 3 a 5).
- Buscador y filtros (Fase 3).
- Anillos y pie con reloj y «Empezar mi día» (Fases 6 y 7).
- En las fichas: «De Ana», «Urge», mensajes, último estatus y avance (Fases 3 y 4).
- Sin el anillo de la derecha, las columnas son más anchas, así que algunas filas de datos caben en una línea.

**Falta de esta fase:** probar el arrastre en un iPhone y un Android reales (Mixel o Eyder). En Chrome con toque emulado ya pasa.

**Decisiones tomadas:** 76 a 81. Mixel eligió las 5 etiquetas del prototipo (quedaron en la migración de la Fase 1, decisión 75) y dejar el estatus en la Fase 3. `next.config.ts` lleva `agentRules: false`, porque `next dev` escribía un `AGENTS.md` genérico en la raíz y las instrucciones viven en `CLAUDE.md`.

**Dudas para Mixel o Eyder:** C14 (textos de error) y C15 (orden de las etiquetas) en `10-pendientes-abiertos.md`.

**Siguiente paso:** la Fase 3 (estatus con historial, avance, filtros y vistas) se construye sobre `src/lib/tablero/`:
- La regla para heredar filtros al crear (`valoresPorFiltro`) ya está probada.
- La hoja y la ficha tienen comentarios donde entra cada cosa.

---

## 2026-12-01 · Fase 1 · datos y cuentas

**Hecho:** migración `20261202002055_cuentas_y_permisos.sql`.
- **Equipo:** uno solo, intra, para todo intralabs.ai (`workspaces.email_domain`), con las cinco etiquetas del prototipo (decisión 75).
- **Personas:** mixel, eyder, david, larry, lou y joss @intralabs.ai quedan dadas de alta por la migración, para que se les puedan enviar pendientes antes de que entren (decisión 74). Mientras no entran, su id es provisional.
- **Cuentas:** al entrar por primera vez con Google, un trigger en `auth.users` liga su fila con el id de su cuenta y el nombre de Google; el cambio de id llega a todas sus fichas y avisos. Quien no estaba dado de alta (pero es de intralabs.ai) recibe su fila en ese momento. La migración también rellena las cuentas que ya habían entrado.
- **Permisos:** políticas RLS en las 14 tablas. Cada quien solo ve su tablero; el remitente lee lo que envió con `enviados()`, solo los campos de `05`. Tabla completa en `05-modelo-de-datos.md`, «Cómo quedó en la base».
- **«Hoy»:** `public.hoy()` en la base y `src/lib/tiempo` en la app (día local, días hábiles, día y noche, saludo, fechas relativas y vencimientos), con los mismos casos.
- `/estado` dice con qué nombre, en qué equipo y qué día es para quien entró: sirve para comprobar en producción que la migración quedó.

**Comprobado:** `pnpm test`: 32 pruebas de tiempo y entrada. `pnpm db:probar`: 64 pruebas en PGlite con cuentas simuladas y los datos de ejemplo del prototipo. Ahí se ve que a alguien dado de alta se le puede asignar una ficha antes de que entre y que, al entrar, la ve; que Eyder no lee, edita ni borra fichas de Ana, ni pidiéndolas por id; que el remitente ve sus 6 enviados sin notas ni historial; que un tercero no ve la conversación; y que sin sesión, o con una cuenta de gmail.com, no se ve ninguna tabla. Para comprobar que las pruebas sí detectan una fuga, se agregó una migración temporal que abría las fichas al remitente: fallaron 5 pruebas. Luego se borró.

**Cambió en el repo:** `pnpm db:probar` ahora es Vitest (proyecto `base`, `supabase/pruebas/`) y reemplaza a `scripts/probar-migraciones.mjs`. También falla si una tabla no tiene RLS, si una política deja pasar a `anon`, si las migraciones traen datos (fuera del equipo, sus seis personas y sus cinco etiquetas) o si aparece `supabase/seed.sql`.

**Falta de esta fase:** nada.

**Decisiones tomadas:** 69 a 75. Las personas y las etiquetas se gestionan con migraciones (una por cada alta o baja).

**Dudas para Mixel o Eyder:** ninguna nueva. B9 quedó resuelta (decisión 75).

**Siguiente paso:** la Fase 2 · El tablero ya corre en paralelo (sesión `mi-dia-fase-2`) y se conecta a este esquema al fusionarse. Se quitan el rewrite de `/` en `next.config.ts` y `scripts/copiar-prototipo.mjs`, y se pinta el tablero real con estas políticas. Las fichas se crean, se editan y se borran directo en `tasks` (el `since_on` lo pone `hoy()`). Las reglas de mover (sección 1 de `02`) van en la base o en una función de servidor, con sus pruebas en `supabase/pruebas/`. En la Fase 4, el tiempo real de Enviados no puede escuchar `tasks`, porque el remitente no la lee: tendrá que ir por Broadcast o por los avisos (decisión 71).

---

## 2026-12-01 · Fase 0 · prototipo publicado sin tareas de ejemplo

**Hecho:** la copia del prototipo que se publica en `/` empieza vacía para todos (decisión 68). La hace `scripts/copiar-prototipo.mjs`; `prototype/index.html` no se tocó.

**Comprobado en local:** la copia generada no trae ninguna tarea de ejemplo; el tablero abre con todas las columnas en 0, sin errores de consola, y se puede crear una tarea.

**Falta de esta fase:** nada.

**Decisiones tomadas:** 68.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** Fase 1, que ya arrancó en otra sesión.

---

## 2026-12-01 · Fase 0 · entrada con Google y prototipo en línea

**Hecho:** se entra solo con la cuenta de Google de intralabs.ai (decisión 66): pantalla de permiso Interno en Google Cloud, Google activo y correo apagado en Supabase, y revisión del dominio en el servidor (`src/lib/auth/dominio.ts`, 3 pruebas). `src/proxy.ts` protege todo menos `/login`, `/no-autorizado`, `/auth/*` y `/api/salud`. Mientras se construye, `/` muestra el prototipo de Eyder detrás del login (decisión 67) y la página de estado pasó a `/estado`, con el correo de quien entró y «Salir». Detalle de la configuración en `docs/despliegue.md`, «Entrada con Google».

**Comprobado en local:** sin sesión, `/`, `/estado` y `/prototipo/index.html` mandan a `/login`; `/api/salud` responde 200 «conectada»; `pnpm revisar` pasa (7 pruebas).

**Falta de esta fase:** nada. Lo de la Fase 1 (fila en `users` al entrar, políticas RLS, workspace) sigue pendiente.

**Decisiones tomadas:** 66 y 67. A7 (SMTP) ya no aplica.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** Fase 1 de `08-backlog.md`. Al entrar, crear la fila de `users` con el id de la cuenta de Google; políticas RLS; función de «hoy». Quitar el prototipo de `/` en la Fase 2.

---

## 2026-12-01 · Fase 0 · cambio de despliegue a Vercel

**Hecho:** ya no se publica en Dokploy: Larry no tenía tiempo y Mixel no tiene acceso (decisión 64). Ahora el job «publicar» de `.github/workflows/revision.yml` publica en Vercel con el token de Mixel cuando la revisión pasa en `main`. `vercel.json` apaga la integración de Git de Vercel. Se quitó `nixpacks.toml`.

**Supabase (decisión 65):** proyecto `mi-dia` (`yymokhlqjwbtrgvyespz`) en una cuenta nueva y gratis, conectado a GitHub con «Deploy to production» desde `main`. La URL y la llave publishable están en `.env`.

**Comprobado:** proyecto `mi-dia` en Vercel. La producción https://mi-dia-phi-silk.vercel.app responde 200. GitHub Actions publicó en producción, primero lanzado a mano y luego con un push normal a `main`. `/api/salud` responde 503 «Faltan variables de Supabase», que es lo esperado mientras no haya base.

**Decisiones tomadas:** decisión 64. La Action no falla si todavía no hay secretos: solo avisa.

**Dudas para Mixel o Eyder:** ninguna nueva.

**Siguiente paso:** igual que la entrada de abajo, Fase 1.

---

## 2026-11-30 · Fase 0 · repo, base y despliegue

**Hecho:** decisiones de la sección A en `09-decisiones.md` (52 a 62). Proyecto Next.js 16 que levanta, con lint, tipos, pruebas (Vitest, 4 pasan) y build en `pnpm revisar`, más la misma revisión en GitHub Actions (`.github/workflows/revision.yml`). Página provisional en `/` y comprobación en `/api/salud`, que dicen si la app llega a la base. Primera migración `supabase/migrations/20261130185613_esquema_inicial.sql`: el esquema de Eyder con `users.id` ligado a Supabase Auth y RLS en las 14 tablas. Se corrió por primera vez en un PostgreSQL real (PGlite): aplica sin errores y bloquea el segundo toque del día, la ficha propia en Recibidos, Hecho sin fecha, el avance de 33% y el título vacío. `pnpm db:probar` repite eso con cada migración nueva.

**Falta de esta fase:** nada de código. La base real, el repo en GitHub y el servicio en Dokploy se dan de alta aparte (ver `docs/despliegue.md`).

**Decisiones tomadas:** sin `output: "standalone"`; `.env` en el repo con valores públicos, para que clonar no pida secretos; Supabase CLI como dependencia del proyecto (`pnpm exec supabase`), sin instalar nada aparte.

**Dudas para Mixel o Eyder:** A7 (servicio de correo para los enlaces de acceso) y A8 (base de pruebas), en `10-pendientes-abiertos.md`.

**Siguiente paso:** Fase 1 de `08-backlog.md`: autenticación, workspace, políticas RLS (las pruebas de permisos van contra la base real con dos cuentas), función única de «hoy» en la zona del usuario y datos de ejemplo.

---

## 2026-11-29 · Fase previa · prototipo y especificación

**Hecho:** prototipo de un solo archivo (`prototype/index.html`) con todo el comportamiento; especificación completa en `docs/`; esquema propuesto en `db/schema.sql`; tokens, tabla del cielo e iconos en `design/`.

**Cómo se comprobó el prototipo:** con pruebas automáticas de navegador (Chromium sin interfaz) sobre cada flujo: mover, crear, enviar, conversación, toque, campana, plan del día, cierre a las 17:00, racha, avance, concentración, vistas, y botones a la vista en cuatro tamaños de pantalla. Sin errores de consola en la última corrida.

**Falta:** todo lo que implica varias personas de verdad: cuentas, base de datos, tiempo real.

**No comprobado:** arrastre en teléfono real; suavidad de animaciones en equipos reales; rendimiento del vidrio en teléfono; el esquema SQL contra una base real (solo se validó su sintaxis).

**Siguiente paso:** Fase 0 del backlog. Mixel decide el stack (`10-pendientes-abiertos.md`, sección A).

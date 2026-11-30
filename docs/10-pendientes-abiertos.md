# 10 · Pendientes abiertos y supuestos

Lo que **no** está decidido. Claude Code: si tu tarea toca algo de esta lista, no lo supongas; pregunta.

## A. Decide Mixel antes de construir

| # | Pregunta | Por qué importa | Nota |
| --- | --- | --- | --- |
| A1 | **Stack:** lenguaje, framework de interfaz, base de datos. | Define todo lo demás. | El esquema está en PostgreSQL solo como punto de partida. No se sabe qué usa hoy la plataforma intra. |
| A2 | **Autenticación:** ¿cuentas propias o las de la plataforma intra? | Define `users` y permisos. | |
| A3 | **Tiempo real:** websocket, eventos del servidor, o el tiempo real de la base de datos. | Enviados, conversación, toques y campana dependen de esto. | |
| A4 | **¿Producto aparte o módulo de la plataforma intra?** | Cambia el repo, la navegación, las cuentas y el nombre. | Eyder no lo ha definido. |
| A5 | **Aplicación web, móvil nativa, o ambas.** | El prototipo es web adaptable. | |
| A6 | Cómo se guarda el orden de las fichas. | Arrastrar mucho no debe reescribir toda la columna. | Se propone posición fraccionaria. |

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
| B9 | ¿Quién crea y edita las etiquetas? | Cinco fijas: Ventas, Marketing, Producto, Finanzas, Operación. |
| B10 | Las fichas en Hecho, ¿se archivan con el tiempo? | Se quedan para siempre. |
| B11 | ¿Qué pasa con las fichas y los envíos de alguien que sale del equipo? | Sin definir. |
| B12 | ¿Hay un administrador que vea todo? | No. Principio actual: nadie ve el tablero de otro. |
| B13 | ¿Queda una sola entrada a Enviados? | Hay dos: el botón del encabezado y el anillo. |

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

## D. Lo que el prototipo no resuelve

- **Varias personas a la vez.** Todo vive en un navegador. No hay conflictos, ni sincronización, ni dos personas moviendo lo mismo.
- **"Deshacer" con servidor.** El prototipo restaura una copia completa del estado. Con base de datos hay que definir qué se deshace y cómo (por ejemplo, la operación inversa durante 5 segundos).
- **Sin conexión.** No se pensó.
- **Volumen.** Nunca se probó con cientos de fichas. La columna Hecho crece sin límite.
- **Arrastre con el dedo.** Solo se probó en emulación, nunca en un teléfono real.
- **Rendimiento del vidrio.** El desenfoque de fondo es caro; nunca se midió en un teléfono de gama media.
- **Suavidad de las animaciones.** Se comprobó que se disparan, no cómo se sienten en un equipo real.
- **Cambio de zona horaria.** Qué pasa con el plan y la racha si alguien viaja.
- **Seguridad y privacidad.** Nada definido más allá de "cada quien ve lo suyo".
- **Idiomas.** Solo español de México.

## E. Estratégico (no bloquea, pero conviene tenerlo presente)

- Un gestor de tareas suelto compite contra herramientas con plan gratuito. La ruta distinta es que sea parte de la plataforma intra: lo que el agente no cierra se le pasa a una persona, y el director lo sigue.
- El ritual de planear y cerrar el día ya lo ofrece Sunsama. Lo que no se encontró junto en otro lado es ritual + delegación con seguimiento + esta sencillez. Es una hipótesis, no un estudio de mercado.

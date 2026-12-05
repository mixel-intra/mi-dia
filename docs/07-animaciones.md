# 07 · Animaciones

Criterio: **la animación explica qué pasó o responde al dedo. Si no hace ninguna de las dos, no va.** Las definiciones exactas (`@keyframes`) están en `prototype/src/*.css`; lo que usa JavaScript, en `prototype/src/body.html`.

Curva estándar: `cubic-bezier(.2,.8,.2,1)`.

**Con `prefers-reduced-motion: reduce` se apaga todo:** animaciones, transiciones y confeti.

## Tablero

| Qué | Cuándo | Cómo | Duración |
| --- | --- | --- | --- |
| Fichas que se recorren | Al mover, crear o borrar | Cada ficha se desliza de su posición anterior a la nueva (técnica FLIP) | 280 ms |
| Ficha que cambia de columna o aparece | Al llegar | Entra con opacidad 0→1, 6 px arriba y escala 0.97 | 260 ms |
| Señal de cambio de estado | Una sola vez al cambiar de columna | Contorno que pulsa alrededor de la ficha | 900 ms |
| Ficha levantada al arrastrar | Mientras se arrastra | Copia flotante con sombra profunda, leve escala y giro; hueco donde caerá | transición 180 ms |
| Columna destino | Al arrastrar encima | Vidrio más opaco y contorno azul de 2 px | 180 ms |
| Palomita | Al marcar hecho | El círculo se llena de verde y la palomita se dibuja | 150 ms |
| Vista expandida ↔ compacta | Al alternar | Cada ficha anima su alto del anterior al nuevo; lo que reaparece entra con fundido; el icono gira al cambiar | 320 ms, fundido 340 ms, icono 280 ms |

## Confeti

Dibujado en un `<canvas>` a pantalla completa, sin bloquear clics.

| Tipo | Cuándo | Detalle |
| --- | --- | --- |
| Chico | Marcar una ficha como hecha | 46 piezas desde la palomita, hacia arriba en abanico; gravedad 0.34; vida ≈ 66 a 96 cuadros |
| Grande | Plan cumplido, tablero limpio, racha de 5, cerrar el día con todo cumplido | Dos cañones desde las esquinas inferiores (120 piezas cada uno) y 260 piezas lloviendo desde arriba (gravedad 0.06, vida ≈ 330 a 420 cuadros) |

- Colores: azul de Hoy, verde, naranja, el color de tinta y un gris claro. Nada de arcoíris.
- Un cuarto de las piezas son redondas; el resto, rectángulos que giran.
- En teléfono: vibración de 10 ms en el chico; patrón más largo en el grande.

## Anillos y racha

| Qué | Cuándo | Cómo |
| --- | --- | --- |
| Arco del anillo | Al cambiar el valor | El arco crece o decrece en 700 ms; el anillo da un pequeño brinco de 500 ms |
| Racha de 5 o más | Mientras dure | Anillo, icono y puntitos en rojo |

## Avance

| Qué | Dónde | Cómo | Duración |
| --- | --- | --- | --- |
| Arrastre fluido | Barra en la ficha abierta | Sube de 1 en 1 mientras arrastras; al soltar se acomoda al múltiplo de 5 | acomodo 200 ms |
| Perilla | Barra en la ficha abierta | Crece a 1.14 al agarrarla | 150 ms |
| Resplandor que respira | Barra en la ficha abierta | La sombra verde va de 6 px a 14 px y regresa | 4.5 s, ida y vuelta |
| Luz que recorre | Barra en la ficha abierta | Un brillo blanco cruza de izquierda a derecha, sin parar | 7 s |
| Luz en las fichas y en Enviados | Barra delgada | El mismo brillo, pero cruza y descansa | ciclo de 14 s (cruza en 7, descansa 7) |
| Cambio de porcentaje | Barra delgada | El ancho se anima | 600 ms |

La luz usa `transform`, no `background-position`, para que no cueste rendimiento. Se pausa al arrastrar fichas.

## Botones, menús y hojas

| Qué | Cómo | Duración |
| --- | --- | --- |
| Botones de icono, pastillas, "+" | Se hunden a escala 0.93 al presionar | 140 ms |
| Botones de texto | Escala 0.96 y opacidad 0.65 al presionar | 140 ms |
| Anillos que son botón | El anillo se hunde a 0.93 | 140 ms |
| Menús y campana | Se despliegan desde arriba a la derecha: opacidad 0→1, 6 px, escala 0.96→1 | 200 ms |
| Selectores segmentados y pastillas | El color cambia con transición | 220 ms |
| Diálogos | Entran desde abajo con fundido | 280 ms |
| Panel de Enviados | Entra desde la derecha; sale igual. En teléfono, desde abajo | entra 360 ms, sale 200 ms |
| "Más detalles" y barra de avance | El contenido entra deslizándose hacia arriba | 260 ms |
| Aviso inferior | Sube 10 px con fundido; se va a los 5 s | 250 ms |
| Pastillas de filtro | Entran con un pequeño salto | 220 ms |

## Pie de página

| Qué | Cuándo | Cómo | Duración |
| --- | --- | --- | --- |
| Sol del reloj | Al cargar | Recorre el arco desde el inicio hasta su lugar, desacelerando | 1.5 s |
| Raya y botón del día | Al aparecer (17:00, o al no haber plan) | Se abren en horizontal y aparecen; el reloj se recorre para quedar centrado el conjunto | 700 ms; fundido 500 ms con 300 ms de retraso |

## Empezar y cerrar el día

Los diálogos se arman por capas, en este orden:

| Retraso | Qué entra |
| --- | --- |
| 0 s | La ilustración: el cielo se aclara y el sol (o la luna) sube, 2.4 s |
| 0.55 s | El saludo |
| 0.8 s | El resumen |
| 1.0 s | Encabezados de sección y marcador |
| 1.1 s en adelante | Las fichas, una tras otra (60 a 70 ms entre cada una) |
| 1.35 s | Consejos y "ver los otros" |
| 1.5 s | Los botones |

En la ilustración:
- Nubes que derivan, 9 s, ida y vuelta.
- Tres pájaros que cruzan en 9, 10 y 11 s, con aleteo cada 0.42 s.
- De noche, estrellas que parpadean cada 2.2 s con desfases.

## Cielo

| Qué | Cómo | Duración |
| --- | --- | --- |
| Cambio de color por hora | Transición de las variables del cielo | 1.2 s |
| Nubes | Cruzan de izquierda a derecha, en bucle | 150, 215 y 265 s |
| Pájaro | Cruza en diagonal con aleteo de 0.38 s | 17 s, cada 35 a 90 s |
| Estrellas | Brillan del 20% al 95% y regresan, cada una a su ritmo | 5 a 12 s |
| Estrella fugaz | Cruza en diagonal dejando estela | 1.15 s, cada 35 a 90 s |

## Bienvenida y entrada al tablero (paquete 2)

- **Saludo:** entra subiendo 22 px en 1.1 s. Al salir se levanta 26 px y se apaga en 0.36 s.
- **Foto:** al entrar al tablero, la capa desenfocada aparece en 1.1 s. Al cambiar de foto, fundido de 0.32 s.
- **Entrada al tablero:** el encabezado baja, las columnas suben una tras otra y las fichas a la vista vuelan a su lugar con un pequeño retraso entre ellas; las que quedan fuera de la pantalla no se animan. Todo termina en 1.3 s.
- **«Te toca»:** el punto verde late cada 2.2 s (un halo que crece y se desvanece).
- **Ficha en escritorio:** entra desde la derecha en 0.36 s; al cerrar no se anima.
- Con `prefers-reduced-motion` nada de esto se mueve: se entra de golpe y el punto queda quieto.

## Lo que se decidió NO animar

- Nada parpadea para llamar la atención, salvo el pulso único al cambiar de estado.
- El botón de cerrar el día no pulsa ni vibra. Si se vuelve un problema que la gente olvide cerrar, esa es la primera opción a probar (ver pendientes abiertos).
- La luz de la barra de avance se hizo deliberadamente lenta: una versión más rápida se rechazó.

# 06 · Diseño

Valores exactos: `design/tokens.css`, `design/tokens.json`, `design/sky.json`. Vista rápida: `design/referencia-visual.html`. La fuente original son los CSS de `prototype/src/`.

## La regla que manda

**El color es señal, nunca decoración.** Esto se corrigió dos veces durante el diseño y es la preferencia más firme del producto:

- Nada de arcoíris ni degradados llamativos en superficies.
- El fondo es neutro. Lo único con color de fondo es la franja de cielo de arriba, y de día es discreta.
- Cada color significa una cosa:

| Color | Token | Significa |
| --- | --- | --- |
| Azul | `--accent`, `--t-doing` | Acento, columna Hoy y su anillo, enlaces, destino al arrastrar |
| Verde | `--ok`, `--t-done` | Hecho, avance, aviso de terminado |
| Naranja | `--warn`, `--t-review` | En revisión, racha (menos de 5) |
| Rojo | `--danger`, `--hot` | Urge, vencido, racha de 5 o más |
| Gris | `--t-todo`, `--ink-3` | Por hacer, datos secundarios |
| Colores de etiqueta | ver `tokens.json` | Solo un punto de 9 px junto al nombre |

## Superficies de vidrio

Todo lo que flota sobre el fondo es vidrio esmerilado: columnas, anillos, buscador, pastillas, botones de icono.

```css
background: var(--glass);
backdrop-filter: blur(26px) saturate(175%);
box-shadow: inset 0 1px 0 var(--edge),        /* filo de luz arriba */
            inset 0 0 0 1px var(--edge-soft), /* contorno suave */
            sombra;
```

- Las **fichas** son más opacas (`--card`) para que el texto se lea sobre cualquier cielo.
- Los **diálogos y hojas** usan `--sheet` con `blur(34px) saturate(180%)`, y detrás un velo `rgba(12,14,22,.30)` con `blur(5px)`.
- **Sombra de las columnas: cae hacia abajo, no a los lados** (`--shadow-col`, con extensión negativa). Si se derrama a los lados, las sombras de dos columnas vecinas se enciman en el hueco y se ve una franja gris. Fue un error real que se corrigió.
- El área que desplaza el tablero necesita relleno abajo para que la sombra no se corte, compensado con margen negativo.

## Tres paletas, mismos nombres

| Paleta | Cuándo |
| --- | --- |
| Clara | Por defecto. |
| Oscura | Cuando el sistema está en modo oscuro. |
| Nocturna | De 19:00 a 6:00, sin importar el sistema. La activa el reloj con el atributo `data-night` en la raíz. Mismos valores que la oscura. |

## El cielo

Un fondo que cambia con la hora local. Se construye con tres capas, de arriba hacia abajo:

1. **Resplandor del horizonte:** un degradado radial ancho y bajito, arriba.
2. **Franja de cielo:** degradado vertical de un color alto a uno más bajo, que se desvanece a transparente.
3. **Base neutra:** cuatro manchas grises muy suaves en las esquinas (`--aurora`) sobre `--bg`.

**Cómo se calcula**
- Posición en el día: `f = (minutos − 360) / 780` → 0 a las 6:00, 1 a las 19:00.
- `design/sky.json` trae 9 filas. Entre fila y fila se interpola linealmente cada número.
- Cada fila da: color alto, color bajo, color del resplandor, **fuerza** (opacidad) y **alcance** (qué tan abajo llega).
- Se escriben en variables CSS: `--sky-top`, `--sky-mid`, `--glow`, `--sky-k`.
- Con alcance 1 la franja termina al 52% de la altura. Con 1.4 (atardecer) llega al 73%.
- Las variables están registradas con `@property` para que el cambio sea una transición de 1.2 s y no un brinco.

**Por qué se ve suave** (esto también costó iteraciones)
- El degradado tiene 11 paradas que siguen una curva de desaceleración, no dos colores con una línea recta.
- Se interpola en **OKLab** (`linear-gradient(to bottom in oklab, …)`), con una versión normal como respaldo. Así no aparece la zona gris muerta entre azul y durazno.
- Hay una fila intermedia a las 16:24 (`f` = 0.8) de crema pálido, justo para que el paso de azul a dorado no pase por caqui.

**Intensidad por hora** (decisión tomada tras quejas de cansancio visual)
- Mañana y mediodía: fuerza 0.40 a 0.46, alcance 0.9. Una franja azul pálido arriba.
- Amanecer: fuerza 0.8, alcance 1.15.
- Hora dorada (≈17:30): fuerza 0.85, alcance 1.15.
- Atardecer (≈18:20 a 19:00): fuerza 1, alcance 1.4. **El único momento en que el cielo toma protagonismo.**
- Noche: azul marino profundo, paleta nocturna.

**Cielo vivo** (apenas perceptible, nunca distrae)
- 3 nubes blancas translúcidas que cruzan en 150, 215 y 265 segundos. De noche desaparecen.
- De día, un pájaro cruza cada 35 a 90 segundos (al azar); tarda 17 s.
- De noche, 20 estrellas de 1.4 a 2.7 px que brillan de vez en cuando, y una estrella fugaz rara (cada 35 a 90 s, dura 1.15 s).
- Todo se pausa al arrastrar una ficha, con la pestaña oculta y con `prefers-reduced-motion`.

> **Paquete 2 (dic 2026):** el cielo dibujado y el «cielo vivo» de esta sección ya no se pintan. El fondo es una fotografía (`public/fondos/`, tres lugares por tres horas, más el corte vertical de la silla) y el tablero la ve desenfocada: una copia chica (`public/fondos/suave/`, 360 px de ancho) con desenfoque de CSS. Las originales se conservan con su nombre. `design/sky.json` se queda como referencia del reloj. Ver `02` §22 y la decisión 154.

## El reloj del día

Un medio círculo en el pie de página, inspirado en la idea de ver avanzar el día (diseño propio).

- SVG de `96 × 54`. Centro del arco en `(48, 46)`, radio `38`.
- El sol va en `x = 48 − 38·cos(π·f)`, `y = 46 − 38·sin(π·f)`.
- Detrás, la pista punteada completa; delante, el arco recorrido con degradado.
- La hora en texto, dentro del arco.
- **Color del sol según la hora:** amarillo amanecer → amarillo intenso al mediodía → naranja en hora dorada → rojo-naranja al atardecer (paradas en `sky.json`).
- **De noche:** luna creciente (un círculo con máscara) en azul `#5b7fe0`, tres estrellitas, y el arco se detiene un poco antes de la luna.
- Al cargar, el sol recorre el arco desde el inicio hasta su lugar en 1.5 s.
- Sin pastilla alrededor: el reloj vive directo sobre el cielo. Cuando aplica, una raya vertical lo separa del botón del día.

## Anillos de la derecha

- Anillo de 50 × 50, radio 19, trazo de 4, extremos redondos; empieza arriba (rotado −90°).
- Dentro, un icono. Debajo, el número y la etiqueta.
- Color del arco: Hoy, azul (`--t-doing`). Racha, naranja (`--warn`), o rojo (`--hot`) con 5 o más. Enviados, color de tinta (`--ink`). El anillo del marcador al cerrar el día es verde (`--ok`).
- La racha lleva cinco puntitos debajo.

## Tipografía

- La del sistema: SF Pro en Apple, Segoe UI en Windows, Roboto en Android. Sin fuentes externas.
- Título "Mi día": 38 px, peso 700, interlineado 1.08, espaciado −0.025em.
- Saludo de empezar y cerrar el día: 28 px, peso 700. Título dentro de la ficha abierta: 23 px, peso 700.
- Números con ancho fijo (`tabular-nums`) donde cambian: anillos, porcentajes, contadores.

## Medidas

| Qué | Valor |
| --- | --- |
| Radio de columna | 28 px |
| Radio de ficha | 18 px |
| Radio de diálogo | 30 px (en teléfono, solo arriba: hoja inferior) |
| Radio de campo | 16 px |
| Botones y pastillas | 999 px |
| Separación entre columnas | 16 px |
| Ancho de columna | mínimo 200 px, máximo 400 px |
| Corte a teléfono | 760 px |

## Ilustraciones de los rituales

Dos escenas SVG dentro de los diálogos, en `prototype/src/body.html` (`#plan .scene` y `#closeDay .scene`):

- **Amanecer:** cielo de azul a durazno, sol con resplandor que sube, dos nubes, tres pájaros que cruzan, dos lomas.
- **Anochecer:** cielo de marino a malva, luna creciente, seis estrellas que parpadean, dos lomas oscuras.

Altura 190 px; 132 px en teléfono y en pantallas bajas; se ocultan por debajo de 620 px de alto.

## Iconos

En `design/icons/`. De línea, trazo de 1.2 a 1.9, extremos redondos, heredan el color del texto. **Sin emojis en ningún lado.**

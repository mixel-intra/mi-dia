# Mi día en Claude (conector)

Con el conector, Claude puede ver y mover tus pendientes de Mi día: «¿qué tengo hoy?», «créame una ficha para cotizar a GOES», «envíale a Larry lo del Rooftop», «escribe en el grupo Ventas que ya quedó», «¿qué me falta por leer?», «márcala como hecha».

Claude hace lo mismo que tú puedes hacer en la página, con tu cuenta: ve solo tu tablero, y solo borra fichas tuyas.

## Cómo conectarlo (una sola vez)

Cada quien lo agrega en su propia cuenta de Claude:

1. En Claude (claude.ai o la app de escritorio), abre **Personalizar → Conectores**.
2. Pica **+** y luego **Agregar conector personalizado**.
3. Nombre: `Mi día`. URL: `https://midia.intralabs.ai/api/mcp`. Pica **Agregar**.
4. Pica **Conectar**. Se abre Mi día: entra con tu Google de intralabs.ai si te lo pide y pica **Permitir**.
5. Listo. En un chat nuevo, revisa que Mi día esté activo en el menú de conectores y pregúntale «¿qué tengo hoy en Mi día?».

Ya conectado, también funciona en la app del celular.

**En Claude Code:**

```bash
claude mcp add --transport http midia https://midia.intralabs.ai/api/mcp
```

Luego, dentro de Claude Code, escribe `/mcp`, elige `midia` y conéctalo (abre la misma pantalla de permiso).

## Qué puede hacer

| Herramienta | Qué hace |
| --- | --- |
| `ver_tablero` | Tu tablero por columna (Recibidos, Por hacer, Hoy, En revisión, Hecho) |
| `ver_ficha` | Una ficha completa: notas, estatus, avance, historial y conversación |
| `crear_ficha` | Crea un pendiente (por defecto en Por hacer) |
| `editar_ficha` | Título, notas, vencimiento, etiqueta (una de las tuyas) |
| `mover_ficha` | Lo pasa de columna; a Hecho para terminarlo |
| `cambiar_estatus` / `cambiar_avance` | El último estatus y el avance (0–100) |
| `enviar_ficha` / `retirar_ficha` | Delegar a alguien del equipo, y retirarlo mientras siga en sus Recibidos |
| `ver_enviados`, `comentar`, `dar_toque` | Seguimiento de lo que enviaste |
| `preparar_archivo` / `adjuntar_archivo` | Poner un archivo (hasta 10 MB) en una ficha, en el chat de alguien o en un grupo |
| `escribir_mensaje` | Escribirle a alguien o a un grupo (con «@Ana» etiqueta). Respeta los renglones; sin Markdown. El grupo se pide por su nombre completo o su id, nunca por un pedazo |
| `ver_chats` / `ver_chat` | Tus grupos y chats con lo último y lo que falta por leer; y lo que se dijo en uno. No los marca como leídos y no incluye «Tu chat» |
| `dar_visto_bueno` / `regresar_ficha` | «Sí, quedó» o «Regresarlo» (con motivo) a lo que enviaste pidiendo visto bueno y ya cerraron. `enviar_ficha` lo pide con `pedir_visto_bueno` |
| `ver_avisos`, `ver_equipo` | La campana; el equipo y las etiquetas |
| `eliminar_ficha` | Borra una ficha tuya. Claude confirma contigo antes |

Lo que Claude escribe por ti se ve como «Mensaje de Claude», para ti y para quien lo recibe. La marca la pone la base (`comments.by_claude`) por el `client_id` del token. Si algún día se conecta otra app, hay que distinguirla ahí.

**Archivos desde claude.ai.** Un texto que escribe Claude (notas, tabla) se adjunta sin más. Para subir un PDF, un Word o una foto, la cuenta de Claude tiene que permitir la salida a internet hacia `yymokhlqjwbtrgvyespz.supabase.co`: **Configuración → Capacidades** (en un plan de equipo lo cambia quien lo administra, en la configuración de la organización). En Claude Code no hace falta.

**¿No aparece algo nuevo?** Claude guarda la lista de herramientas: desconecta y vuelve a conectar Mi día, y abre un chat nuevo.

Por ahora no puede empezar ni cerrar el día: eso se hace en la página.

## Quitarle el acceso

En Claude: **Personalizar → Conectores → Mi día → Desconectar**. Desde ahí Claude deja de usar tu Mi día; el permiso que ya tenía puede durar hasta una hora.

Si alguien sale del equipo, además hay que borrar (o bloquear) su usuario en Supabase → Authentication → Users: así se corta también cualquier conexión que haya dejado.

## Cómo funciona (para quien lo mantiene)

- **Ruta:** `src/app/api/mcp/route.ts`. MCP por HTTP sin estado (`WebStandardStreamableHTTPServerTransport` del SDK oficial `@modelcontextprotocol/sdk`, solo POST).
- **Herramientas:** `src/lib/mcp/herramientas.ts`. Usan las mismas reglas (`reglas.ts`) y el mismo núcleo que la página (`src/lib/tablero/nucleo.ts` y `nucleo-delegar.ts`), a través de `puertos` (`puertos-supabase.ts` en producción; un tablero en memoria en `herramientas.test.ts`).
- **Permisos (OAuth 2.1):** los da el servidor OAuth de Supabase Auth del proyecto, en beta (decisión 115).
  - Claude lee `/.well-known/oauth-protected-resource/api/mcp`, que apunta a `https://yymokhlqjwbtrgvyespz.supabase.co/auth/v1`.
  - Se registra solo (registro dinámico) y manda a la persona a `/oauth/consent`. Esa pantalla está en `src/app/oauth/`, con su login y su regreso (`src/lib/auth/siguiente.ts`).
  - Con el registro dinámico, cualquiera podría registrar una app con un nombre que parezca de confianza. Por eso la pantalla y `/oauth/decision` solo permiten apps que regresan a Claude: `https://claude.ai`, `https://claude.com` o `http://localhost` para Claude Code (`src/lib/mcp/clientes.ts`). A cualquier otra se le muestra «No es Claude» y no se puede permitir.
  - El token que recibe Claude es un JWT de Supabase de esa persona. `src/lib/mcp/token.ts` revisa firma, emisor, vencimiento y que el correo sea de intralabs.ai, y con ese mismo token se arma el cliente de Supabase, así que la RLS aplica igual que en la página.
- **Configuración en Supabase:** ver `docs/despliegue.md`, «Conector de Claude».
- **Agregar una herramienta:** primero la operación en el núcleo (si no existe), luego el puerto, luego la herramienta y su prueba en `herramientas.test.ts`.

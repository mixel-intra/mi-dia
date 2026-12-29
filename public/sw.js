// Recibe las notificaciones de Mi día aunque la ventana esté cerrada (docs/02, sección 42).
// No toca las visitas ni guarda páginas: solo enseña el aviso y, al tocarlo, abre su lugar.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// El número del icono. La app guarda aquí cuánto hay sin ver; cada aviso con la app cerrada suma uno.
// Si hay una ventana viva, ella pone el número exacto (useNumerito.ts).
async function sumarUno() {
  if (!self.navigator.setAppBadge) return;
  const c = await caches.open("mi-dia:cuenta");
  const n = Number(await (await c.match("/cuenta"))?.text()) || 0;
  await c.put("/cuenta", new Response(String(n + 1)));
  await self.navigator.setAppBadge(n + 1);
  for (const v of await ventanas()) v.postMessage({ midia: "cuenta" });
}

const ventanas = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

/** ¿La ventana que tengo enfrente ya enseña eso? Responde ella; si no contesta, no. */
function loEstoyViendo(ventana, abrir) {
  return new Promise((listo) => {
    const canal = new MessageChannel();
    canal.port1.onmessage = (e) => listo(e.data === true);
    setTimeout(() => listo(false), 500);
    ventana.postMessage({ midia: "viendo", abrir }, [canal.port2]);
  });
}

async function avisar(n) {
  await sumarUno().catch(() => undefined);
  // Safari pide enseñar siempre algo por cada aviso; Chrome deja callarlo si ya se está viendo.
  if (self.navigator.userAgentData) {
    const enfrente = (await ventanas()).find((v) => v.focused);
    if (enfrente && (await loEstoyViendo(enfrente, n.abrir))) return;
  }
  await self.registration.showNotification(n.titulo, {
    body: n.texto,
    tag: n.marca,
    renotify: true,
    icon: "/icono-192.png",
    lang: "es-MX",
    data: { abrir: n.abrir },
  });
}

self.addEventListener("push", (e) => {
  let n = null;
  try {
    n = e.data.json();
  } catch {
    // Sin contenido legible: abajo sale uno genérico.
  }
  e.waitUntil(avisar(n && n.titulo ? n : { titulo: "Mi día", texto: "Tienes algo nuevo", marca: "mi-dia", abrir: "" }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const abrir = e.notification.data?.abrir ?? "";
  e.waitUntil(
    (async () => {
      const abiertas = await ventanas();
      const una = abiertas.find((v) => v.focused) ?? abiertas.find((v) => new URL(v.url).pathname === "/") ?? abiertas[0];
      if (!una) return self.clients.openWindow(abrir ? `/?abrir=${encodeURIComponent(abrir)}` : "/");
      una.postMessage({ midia: "abrir", abrir });
      return una.focus().catch(() => undefined);
    })(),
  );
});

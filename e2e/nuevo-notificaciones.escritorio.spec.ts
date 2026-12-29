// Notificaciones (docs/02, sección 42), contra /prueba?nuevo. El servicio de avisos del navegador se
// imita: Chrome le entrega a sw.js un aviso como si hubiera llegado de internet.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const abrirMenu = (page: Page) => page.locator(".n-yo").click();
const interruptor = (page: Page) => page.getByRole("switch", { name: "Notificaciones" });

/** El permiso ya está dado y suscribirse no sale a internet. */
async function conPermiso(page: Page) {
  await page.context().grantPermissions(["notifications"]);
  await page.addInitScript(() => {
    let viva = localStorage.getItem("prueba:suscrita") === "1";
    const s = {
      endpoint: "https://fcm.googleapis.com/fcm/send/x",
      options: {},
      toJSON: () => ({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys: { p256dh: "B".repeat(87), auth: "A".repeat(22) } }),
      unsubscribe: async () => { viva = false; localStorage.setItem("prueba:suscrita", "0"); return true; },
    };
    PushManager.prototype.getSubscription = async () => (viva ? s : null) as never;
    PushManager.prototype.subscribe = async () => { viva = true; localStorage.setItem("prueba:suscrita", "1"); return s as never; };
  });
}

/** Deja sw.js listo y regresa cómo entregarle un aviso y qué enseñó. */
async function conServicio(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  let registro = "";
  cdp.on("ServiceWorker.workerRegistrationUpdated", (e) => { registro = e.registrations.find((r) => !r.isDeleted)?.registrationId ?? registro; });
  await cdp.send("ServiceWorker.enable");
  await expect.poll(() => registro).not.toBe("");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  // Lo que sw.js pide enseñar se apunta aquí y no sale en la pantalla: la lista que regresa Chrome
  // depende del centro de notificaciones de la máquina y en la Mac a veces llega vacía.
  const sw = page.context().serviceWorkers()[0] ?? (await page.context().waitForEvent("serviceworker"));
  await sw.evaluate(() => {
    const yo = self as unknown as { registration: ServiceWorkerRegistration; enseñadas: Map<string, { titulo: string; o: NotificationOptions }> };
    yo.enseñadas = new Map();
    yo.registration.showNotification = async (titulo, o = {}) => void yo.enseñadas.set(o.tag ?? "", { titulo, o });
  });
  return {
    llega: (n: object) => cdp.send("ServiceWorker.deliverPushMessage", { origin: new URL(page.url()).origin, registrationId: registro, data: JSON.stringify(n) }),
    aLaVista: () =>
      sw.evaluate(() => [...(self as unknown as { enseñadas: Map<string, { titulo: string; o: NotificationOptions }> }).enseñadas.values()].map((n) => `${n.titulo} | ${n.o.body}`)),
    toca: (marca: string) =>
      sw.evaluate((m) => {
        const { enseñadas } = self as unknown as { enseñadas: Map<string, { titulo: string; o: NotificationOptions }> };
        const Evento = (globalThis as unknown as { ExtendableEvent: new (t: string) => Event }).ExtendableEvent;
        const notification = { data: enseñadas.get(m)!.o.data, close: () => enseñadas.delete(m) };
        self.dispatchEvent(Object.defineProperty(new Evento("notificationclick"), "notification", { value: notification }));
      }, marca),
  };
}

test("se prende en el menú de mi foto, se queda al volver y se apaga", async ({ page }) => {
  await conPermiso(page);
  await page.goto("/prueba?nuevo&tablero");
  await abrirMenu(page);
  await expect(interruptor(page)).toHaveAttribute("aria-checked", "false");
  await interruptor(page).click();
  await expect(interruptor(page)).toHaveAttribute("aria-checked", "true");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("mi-dia:notificaciones"))).toBe("1");
  await page.reload();
  await abrirMenu(page);
  await expect(interruptor(page)).toHaveAttribute("aria-checked", "true");
  await interruptor(page).click();
  await expect(interruptor(page)).toHaveAttribute("aria-checked", "false");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("prueba:suscrita"))).toBe("0");
});

test("si el navegador las bloqueó, lo dice y no hay interruptor", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Notification, "permission", { get: () => "denied" }));
  await page.goto("/prueba?nuevo&tablero");
  await abrirMenu(page);
  await expect(page.getByText("Bloqueadas en los ajustes")).toBeVisible();
  await expect(interruptor(page)).toHaveCount(0);
});

test("llega, se toca y abre ese chat; con el chat enfrente ya no sale", async ({ page }) => {
  await conPermiso(page);
  await page.goto("/prueba?nuevo&tablero");
  await abrirMenu(page);
  await interruptor(page).click();
  const s = await conServicio(page);
  const n = { titulo: "Ana", texto: "¿Lo viste?", marca: "chat:ana", abrir: "chat:ana" };
  await s.llega(n);
  await expect.poll(s.aLaVista).toEqual(["Ana | ¿Lo viste?"]);

  await s.toca("chat:ana");
  await expect(page.locator(".n-panel").getByText("Ana Ríos").first()).toBeVisible();
  await expect.poll(s.aLaVista).toEqual([]);

  await page.bringToFront();
  await s.llega(n);
  await s.llega({ titulo: "Diego", texto: "Va", marca: "chat:diego", abrir: "chat:diego" });
  await expect.poll(s.aLaVista).toEqual(["Diego | Va"]);
});

test("con la ventana cerrada abre directo ahí, y la dirección queda limpia", async ({ page }) => {
  await page.goto("/prueba?nuevo&home&abrir=chat%3Aana");
  await expect(page.locator(".n-panel").getByText("Ana Ríos").first()).toBeVisible();
  expect(page.url()).not.toContain("abrir");
});

test("si esa ficha ya no está, lo dice", async ({ page }) => {
  await page.goto("/prueba?nuevo&tablero&abrir=ficha%3Ano-existe");
  await expect(page.getByText("Ese pendiente ya no está en tu tablero.").first()).toBeVisible({ timeout: 10_000 });
});

test("solo en mi horario, en Configuración: sale al prenderlas, empieza en horas de oficina y se queda como lo dejé", async ({ page }) => {
  await conPermiso(page);
  await page.goto("/prueba?nuevo&tablero");
  await abrirMenu(page);
  const horario = page.getByRole("switch", { name: "Solo en mi horario" });
  await interruptor(page).click();
  // El menú solo prende y apaga.
  await expect(interruptor(page)).toHaveAttribute("aria-checked", "true");
  await expect(horario).toHaveCount(0);
  const enConfiguracion = async () => {
    await page.getByRole("menuitem", { name: "Configuración" }).click();
    await page.locator("dialog.settings").getByRole("button", { name: "Notificaciones" }).click();
  };
  await enConfiguracion();
  await expect(horario).toHaveAttribute("aria-checked", "false");
  await horario.click();
  const dia = (nombre: string) => page.getByRole("button", { name: nombre, exact: true });
  await expect(dia("Lunes")).toHaveAttribute("aria-pressed", "true");
  await expect(dia("Sábado")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByLabel("Desde")).toHaveValue("09:00");
  await dia("Sábado").click();
  await page.getByLabel("Hasta").fill("20:30");
  const axe = await new AxeBuilder({ page }).include("dialog.settings").analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await page.waitForTimeout(600);
  await page.keyboard.press("Escape");
  await abrirMenu(page);
  await enConfiguracion();
  await expect(dia("Sábado")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Hasta")).toHaveValue("20:30");
});

test("el icono lleva lo que no he visto, y con la app cerrada suma", async ({ page, context }) => {
  await conPermiso(page);
  await page.addInitScript(() => {
    const w = window as unknown as { numeros: number[] };
    w.numeros = [];
    navigator.setAppBadge = async (n) => void w.numeros.push(n ?? -1);
    navigator.clearAppBadge = async () => void w.numeros.push(0);
  });
  await page.goto("/prueba?nuevo&tablero");
  const ultimo = () => page.evaluate(() => (window as unknown as { numeros: number[] }).numeros.at(-1));
  // El número sale cuando carga el chat.
  await expect(page.locator(".n-tres")).toHaveText(/[1-9]/);
  const chats = Number(await page.locator(".n-tres").innerText());
  await expect.poll(ultimo).toBeGreaterThanOrEqual(chats);
  const antes = (await ultimo())!;
  await abrirMenu(page);
  await interruptor(page).click();
  const s = await conServicio(page);
  const guardado = () => page.evaluate(async () => (await (await caches.open("mi-dia:cuenta")).match("/cuenta"))?.text());
  await expect.poll(guardado).toBe(String(antes));

  // Sin ventana de la app (una página en blanco del mismo sitio): suma sola.
  const otra = await context.newPage();
  await otra.goto("/icono-192.png");
  await page.goto("/manifest.webmanifest");
  await s.llega({ titulo: "Ana", texto: "Hola", marca: "chat:ana", abrir: "chat:ana" });
  await expect.poll(guardado).toBe(String(antes + 1));

  // Al abrirla, vuelve al número exacto.
  await page.goto("/prueba?nuevo&tablero");
  await expect.poll(guardado).toBe(String(antes));
});

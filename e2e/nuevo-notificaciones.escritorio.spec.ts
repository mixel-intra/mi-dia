// Notificaciones (docs/02, sección 42), contra /prueba?nuevo. El servicio de avisos del navegador se
// imita: Chrome le entrega a sw.js un aviso como si hubiera llegado de internet.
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
  return {
    llega: (n: object) => cdp.send("ServiceWorker.deliverPushMessage", { origin: new URL(page.url()).origin, registrationId: registro, data: JSON.stringify(n) }),
    aLaVista: () => page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => `${n.title} | ${n.body}`)),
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

  const [sw] = page.context().serviceWorkers();
  await sw.evaluate(async () => {
    const yo = self as unknown as { registration: ServiceWorkerRegistration };
    const [notification] = await yo.registration.getNotifications();
    const Evento = (globalThis as unknown as { NotificationEvent: new (t: string, o: object) => Event }).NotificationEvent;
    self.dispatchEvent(new Evento("notificationclick", { notification }));
  });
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

// Conversaciones (docs/02, sección 30): a quién le debo respuesta, responder ahí mismo, despachar
// sin responder, la marca «Te toca» en la tarjeta y «Pedir visto bueno» al cerrar algo recibido.
import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, ficha } from "./ayudas";

const boton = (page: Page) => page.getByRole("button", { name: /^Conversaciones/ });
const panel = (page: Page) => page.getByRole("region", { name: "Conversaciones" });

test("la burbuja dice cuántas me tocan y el panel las lista con su último mensaje", async ({ page }) => {
  await abrirTablero(page);
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te tocan 2");
  await boton(page).click();
  await expect(panel(page).locator(".chat-row.toca")).toHaveCount(2);
  await expect(panel(page)).toContainText("Aprobar el presupuesto de pauta de diciembre");
  await expect(panel(page)).toContainText("¿Me confirmas hoy?");
  // La tarjeta de lo recibido lleva la misma marca.
  await expect(ficha(page, "Aprobar el presupuesto de pauta").locator(".toca")).toHaveText("Te toca");
});

test("verla no la quita; responder ahí mismo la pasa a «Esperando respuesta»", async ({ page }) => {
  await abrirTablero(page);
  await boton(page).click();
  const fila = panel(page).locator(".chat-row", { hasText: "Aprobar el presupuesto de pauta" });
  await fila.locator(".chat-main").click();
  await expect(fila.locator(".chat-hilo")).toContainText("¿Me confirmas hoy?");
  // Abrirla la lee, pero sigue tocándome.
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te tocan 2");
  await fila.getByPlaceholder(/Escríbele a Diego/).fill("Sí, hoy te confirmo");
  await page.keyboard.press("Enter");
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te toca 1");
  await expect(panel(page)).toContainText("Esperando respuesta · 2");
  const abajo = panel(page).locator(".chat-row:not(.toca)", { hasText: "Aprobar el presupuesto de pauta" });
  await expect(abajo).toContainText("Tú: Sí, hoy te confirmo");
  // Baja ya recogida; se puede volver a abrir.
  await expect(abajo.locator(".chat-hilo")).toHaveCount(0);
  await abajo.locator(".chat-main").click();
  await expect(abajo.locator(".chat-hilo")).toBeVisible();
  await expect(ficha(page, "Aprobar el presupuesto de pauta").locator(".toca")).toHaveCount(0);
});

test("la palomita la despacha sin responder", async ({ page }) => {
  await abrirTablero(page);
  await boton(page).click();
  await panel(page).getByRole("button", { name: /No necesita respuesta: Enviar accesos del pixel/ }).click();
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te toca 1");
  await expect(panel(page)).not.toContainText("Enviar accesos del pixel");
  await panel(page).getByRole("button", { name: /No necesita respuesta/ }).click();
  await expect(boton(page)).toHaveAccessibleName("Conversaciones");
  await expect(panel(page)).toContainText("Estás al día. Nadie espera respuesta tuya.");
});

test("Esc y tocar fuera cierran el panel", async ({ page }) => {
  await abrirTablero(page);
  await boton(page).click();
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await boton(page).click();
  await page.mouse.click(10, 400);
  await expect(panel(page)).toHaveCount(0);
});

test("cerré algo recibido que no pedía visto bueno: lo pido y queda «En espera»", async ({ page }) => {
  await abrirTablero(page);
  const tarjeta = ficha(page, "Aprobar el presupuesto de pauta");
  await tarjeta.getByRole("button", { name: "Marcar como hecho" }).click();
  await expect(tarjeta.locator(".wait")).toHaveCount(0);
  await tarjeta.click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await hoja.getByRole("button", { name: "Pedir visto bueno" }).click();
  await expect(page.locator(".toast")).toContainText("Visto bueno pedido a Diego");
  await expect(hoja).toContainText("En espera del visto bueno de Diego");
  await expect(hoja.getByRole("button", { name: "Pedir visto bueno" })).toHaveCount(0);
  await expect(tarjeta.locator(".wait")).toHaveText("En espera");
});

test("una ficha mía ya cerrada: elijo a quién le pido el visto bueno y queda «En espera»", async ({ page }) => {
  await abrirTablero(page);
  const tarjeta = ficha(page, "Conciliar pagos");
  // En la tarjeta no hay botón: solo en lo que me enviaron.
  await expect(tarjeta.getByRole("button", { name: "Pedir visto bueno" })).toHaveCount(0);
  await tarjeta.click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await hoja.getByLabel("Pedir visto bueno a").selectOption({ label: "Ana Ríos" });
  await expect(page.locator(".toast")).toContainText("Visto bueno pedido a Ana");
  await expect(hoja).toContainText("En espera del visto bueno de Ana");
  await expect(hoja.getByLabel("Pedir visto bueno a")).toHaveCount(0);
  await expect(tarjeta.locator(".wait")).toHaveText("En espera");
  await page.keyboard.press("Escape");
  await page.locator(".btn-enviados").click();
  await expect(page.locator("dialog.drawer[open]").getByRole("region", { name: "En espera" })).toContainText("Conciliar pagos de noviembre");
});

test("una ficha mía abierta no ofrece pedir visto bueno", async ({ page }) => {
  await abrirTablero(page);
  await ficha(page, "Armar caso de éxito").click();
  await expect(page.locator("dialog.hoja.ficha[open]")).toBeVisible();
  await expect(page.getByLabel("Pedir visto bueno a")).toHaveCount(0);
});

// ── docs/02, sección 31 ──
test("«Visto» bajo mi último mensaje cuando la otra persona ya lo vio", async ({ page }) => {
  await abrirTablero(page);
  await boton(page).click();
  const fila = panel(page).locator(".chat-row", { hasText: "Probar el flujo de recuperación" });
  await expect(fila).toContainText("Tú: ¿Lo pruebas el jueves con dos leads reales?");
  await fila.locator(".chat-main").click();
  await expect(fila.locator(".msg.mine small")).toHaveText(/Tú · ayer .* · Visto$/);
  // Lo que escribo ahora todavía no lo ve nadie.
  await fila.getByPlaceholder(/Escríbele a Sofía/).fill("¿Va?");
  await page.keyboard.press("Enter");
  await expect(fila.locator(".msg.mine small").last()).not.toContainText("Visto");
  await expect(fila.locator(".msg.mine small").first()).not.toContainText("Visto");
});

test("en chats solo hay chats: ni vistos buenos que debo ni lo que espero", async ({ page }) => {
  await abrirTablero(page, "?visto&muestra");
  await expect(boton(page)).toHaveAccessibleName("Conversaciones: te tocan 2");
  await boton(page).click();
  await expect(panel(page)).not.toContainText("visto bueno");
  await expect(panel(page)).not.toContainText("En espera");
});

test("Enviados: «En espera» lista lo que cerré y falta que me aprueben; «Por persona» titula lo demás", async ({ page }) => {
  await abrirTablero(page, "?muestra");
  await page.locator(".btn-enviados").click();
  const enviados = page.locator("dialog.drawer[open]");
  const espera = enviados.getByRole("region", { name: "En espera" });
  await expect(espera.locator(".sx-turn-h")).toContainText("En espera1");
  await expect(espera.locator(".sent-row")).toContainText("Cotización del evento de enero");
  await expect(espera.locator(".sent-row")).toContainText("Ana · Ya lo cerraste: falta su visto bueno");
  await expect(enviados.locator(".sx-h-solo")).toHaveText("Por persona");
  // Tocarla abre la ficha.
  await espera.locator(".s-top").click();
  await expect(page.locator("dialog.hoja.ficha[open]")).toContainText("En espera del visto bueno de Ana");
});

test("«Pedir visto bueno» desde la tarjeta, sin abrirla", async ({ page }) => {
  await abrirTablero(page);
  const tarjeta = ficha(page, "Aprobar el presupuesto de pauta");
  await expect(tarjeta.getByRole("button", { name: "Pedir visto bueno" })).toHaveCount(0);
  await tarjeta.getByRole("button", { name: "Marcar como hecho" }).click();
  await tarjeta.getByRole("button", { name: "Pedir visto bueno" }).click();
  await expect(page.locator("dialog.hoja.ficha[open]")).toHaveCount(0);
  await expect(tarjeta.locator(".wait")).toHaveText("En espera");
  await expect(tarjeta.getByRole("button", { name: "Pedir visto bueno" })).toHaveCount(0);
  await page.locator(".btn-enviados").click();
  await expect(page.locator("dialog.drawer[open]").getByRole("region", { name: "En espera" })).toContainText("Aprobar el presupuesto de pauta");
});

test("«Ver pendiente» desde el chat: lo recibido abre su ficha; lo enviado, su fila en Enviados", async ({ page }) => {
  await abrirTablero(page);
  await boton(page).click();
  const recibida = panel(page).locator(".chat-row", { hasText: "Aprobar el presupuesto de pauta" });
  await recibida.locator(".chat-main").click();
  await recibida.getByRole("button", { name: "Ver pendiente" }).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.locator("dialog.hoja.ficha[open]")).toContainText("Aprobar el presupuesto de pauta de diciembre");
  await page.keyboard.press("Escape");
  await boton(page).click();
  const enviada = panel(page).locator(".chat-row", { hasText: "Enviar accesos del pixel" });
  await enviada.locator(".chat-main").click();
  await enviada.getByRole("button", { name: "Ver pendiente" }).click();
  await expect(page.locator("dialog.drawer[open] .sent-row.is-open", { hasText: "Enviar accesos del pixel al cliente nuevo" })).toBeVisible();
});

// ── docs/02, sección 33: el lado de quien aprueba ──
test("Sofía me pide visto bueno de algo suyo: aviso, fila en «Te toca» solo para aprobar o regresar, y sale al responder", async ({ page }) => {
  await abrirTablero(page, "?muestra");
  await page.locator(".btn-campana").click();
  await page.locator(".menu.notif .notif-item", { hasText: "Sofía pide tu visto bueno" }).click();
  const enviados = page.locator("dialog.drawer[open]");
  const fila = enviados.locator(".sent-row.is-open", { hasText: "Guion del video de fin de año" });
  await expect(fila).toContainText("Sofía ya lo cerró. ¿Quedó bien?");
  // No es mía: ni escribirle, ni toque, ni eliminar.
  await expect(fila.locator(".s-acts")).toHaveCount(0);
  await fila.getByRole("button", { name: "Sí, quedó" }).click();
  // Ya respondí: la pregunta se va.
  await expect(enviados.locator(".sent-row", { hasText: "Guion del video de fin de año" }).getByRole("button", { name: "Sí, quedó" })).toHaveCount(0);
});

test("«En espera» de Enviados se pliega y se despliega", async ({ page }) => {
  await abrirTablero(page, "?muestra");
  await page.locator(".btn-enviados").click();
  const espera = page.locator("dialog.drawer[open]").getByRole("region", { name: "En espera" });
  await expect(espera.locator(".sent-row")).toHaveCount(1);
  await espera.getByRole("button", { name: /En espera/ }).click();
  await expect(espera.locator(".sent-row")).toHaveCount(0);
  await espera.getByRole("button", { name: /En espera/ }).click();
  await expect(espera.locator(".sent-row")).toHaveCount(1);
});

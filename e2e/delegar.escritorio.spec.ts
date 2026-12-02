// Fase 4 en escritorio (1280 px): casos de docs/02, secciones 3, 4 y 5, contra /prueba
// (Eyder; Ana, Diego, Sofía y Luis solo existen en estos datos de prueba).

import { expect, test, type Page } from "@playwright/test";
import { abrirTablero, aviso, columna, ficha, titulos } from "./ayudas";

test.beforeEach(async ({ page }) => {
  await abrirTablero(page);
});

const hoja = (page: Page) => page.locator("dialog.hoja");
const panel = (page: Page) => page.locator("dialog.drawer").first();
const fila = (page: Page, titulo: string) => panel(page).locator(".sent-row", { hasText: titulo });

async function abrirEnviados(page: Page) {
  await page.getByRole("button", { name: "Enviados", exact: true }).click();
  await expect(panel(page).locator(".sent-sum")).toBeVisible();
}

test("la recibida: «De Diego», «Urge» y 1 sin leer; al abrirla, franja roja y conversación; luego queda leída", async ({ page }) => {
  const titulo = "Aprobar el presupuesto de pauta de diciembre";
  const tarjeta = ficha(page, titulo);
  await expect(tarjeta.locator(".from-txt")).toHaveText("De Diego");
  await expect(tarjeta.locator(".urge")).toHaveText("Urge");
  await expect(tarjeta.locator(".cmt.unread")).toHaveText("1");

  await tarjeta.click();
  await expect(hoja(page).locator(".from-note")).toHaveText("De Diego Lara · hace 2 días");
  await expect(hoja(page).locator(".urge-note")).toHaveText("Diego te dio un toque: esto urge.");
  await expect(hoja(page).locator(".chat-bar")).toContainText("Conversación con Diego · 1");
  await expect(hoja(page).locator(".msg")).toContainText("Es para arrancar el lunes");
  await expect(hoja(page).locator(".msg-sys")).toContainText("Diego dio un toque: esto urge · hoy 8:50");
  await expect(hoja(page).getByLabel("Enviar a")).toHaveCount(0); // una recibida no se reenvía
  await hoja(page).getByRole("button", { name: "Listo" }).click();

  await expect(tarjeta.locator(".cmt")).toHaveText("1");
  await expect(tarjeta.locator(".cmt.unread")).toHaveCount(0);
  await expect(tarjeta.locator(".urge")).toBeVisible(); // «Urge» sigue hasta que cambie de columna
});

test("pasar la recibida a Hoy apaga «Urge» y deja las iniciales del remitente", async ({ page }) => {
  const titulo = "Aprobar el presupuesto de pauta de diciembre";
  await ficha(page, titulo).focus();
  await page.keyboard.press("Shift+ArrowRight"); // a Por hacer
  await page.keyboard.press("Shift+ArrowRight"); // a Hoy
  expect(await titulos(page, "doing")).toContain(titulo);
  await expect(ficha(page, titulo).locator(".urge")).toHaveCount(0);
  await expect(ficha(page, titulo).locator(".avatar")).toHaveText("DL");
});

test("escribirle desde la ficha: Enter manda el mensaje sin cerrar la hoja", async ({ page }) => {
  await ficha(page, "Aprobar el presupuesto").click();
  const campo = hoja(page).getByPlaceholder("Escríbele a Diego…");
  await campo.fill("Ya lo reviso y te confirmo");
  await campo.press("Enter");
  await expect(hoja(page)).toBeVisible();
  await expect(hoja(page).locator(".msg.mine")).toContainText("Ya lo reviso y te confirmo");
  await expect(hoja(page).locator(".chat-bar")).toContainText("Conversación con Diego · 2");
});

test("enviar con «Enviar a»: deja mi tablero, «Enviado a Ana Ríos» con «Ver» y aparece en Enviados como Recibido", async ({ page }) => {
  const titulo = "Definir oferta de enero: garantía y bonos";
  await ficha(page, titulo).click();
  await hoja(page).locator("summary", { hasText: "Más detalles" }).click();
  await hoja(page).getByLabel("Enviar a").selectOption({ label: "Ana Ríos" });
  await expect(hoja(page).getByRole("button", { name: "Enviar" })).toBeVisible();
  await expect(hoja(page).locator("fieldset", { hasText: "Estado" })).toBeHidden();
  await hoja(page).getByRole("button", { name: "Enviar" }).click();

  await expect(ficha(page, titulo)).toHaveCount(0);
  await expect(aviso(page)).toContainText("Enviado a Ana Ríos");
  await aviso(page).getByRole("button", { name: "Ver" }).click();
  await expect(panel(page).locator(".chip input:checked")).toHaveCount(1);
  await expect(fila(page, titulo).locator(".status")).toHaveText("Recibido");
  await expect(fila(page, titulo).locator(".s-meta")).toContainText("Enviado hoy · aún sin acomodar");
});

test("crear con «Para»: no aparece en mi tablero y sí en Enviados", async ({ page }) => {
  await page.getByRole("button", { name: "Nuevo pendiente", exact: true }).click();
  await hoja(page).getByLabel("Título").fill("Revisar el contrato con Luis");
  await hoja(page).getByLabel("Para").selectOption({ label: "Luis Peña" });
  await hoja(page).getByRole("button", { name: "Enviar" }).click();
  await expect(ficha(page, "Revisar el contrato con Luis")).toHaveCount(0);
  await expect(aviso(page)).toContainText("Enviado a Luis Peña");
  await abrirEnviados(page);
  await expect(fila(page, "Revisar el contrato con Luis")).toBeVisible();
});

test("Enviados: encabezado, «Abiertos» por defecto, «Hechos», «Todos» y «Cambió»", async ({ page }) => {
  await abrirEnviados(page);
  await expect(panel(page).locator(".sent-sum")).toHaveText("6 enviados · 1 hecho · 2 sin acomodar");
  await expect(panel(page).getByLabel("Abiertos")).toBeChecked();
  await expect(panel(page).locator(".sent-head")).toHaveText([/Ana Ríos\s*0 de 2 hechos/, /Diego Lara\s*1 de 2 hechos/, /Sofía Méndez/, /Luis Peña/]);
  await expect(fila(page, "Reporte de leads")).toHaveCount(0); // está en Hecho
  await expect(fila(page, "Agendar llamada").locator(".status")).toHaveClass(/stale/);
  await expect(fila(page, "Agendar llamada").locator(".s-meta")).toContainText("sigue sin acomodar");

  await panel(page).locator("label", { hasText: "Hechos" }).click();
  await expect(fila(page, "Reporte de leads").locator(".s-meta")).toContainText("Cambió · Enviado hace 5 días · hecho ayer");
  await panel(page).locator("label", { hasText: "Todos" }).click();
  await expect(panel(page).locator(".sent-row")).toHaveCount(6);

  await panel(page).locator(".chip", { hasText: "Diego Lara" }).click();
  await expect(panel(page).locator(".sent-row")).toHaveCount(2);
});

test("conversación desde Enviados: 1 sin leer → al abrirla 0; responder; un toque por día con su línea", async ({ page }) => {
  await abrirEnviados(page);
  const accesos = fila(page, "Enviar accesos del pixel");
  await expect(accesos.locator(".cmt.unread")).toHaveText("1");
  await accesos.locator(".s-top").click();
  await expect(accesos.locator(".chat-bar")).toContainText("Conversación con Ana · 2");
  await expect(accesos.locator(".cmt.unread")).toHaveCount(0);

  await accesos.getByPlaceholder("Escríbele a Ana…").fill("Gracias, avísame cuando quede");
  await accesos.getByRole("button", { name: "Enviar comentario" }).click();
  await expect(accesos.locator(".msg.mine").last()).toContainText("Gracias, avísame cuando quede");

  await accesos.getByRole("button", { name: "Dar un toque: esto urge" }).click();
  await expect(accesos.getByRole("button", { name: "Toque enviado hoy" })).toBeDisabled();
  await expect(accesos.locator(".msg-sys")).toContainText("Diste un toque: esto urge · hoy");
  await expect(accesos.locator(".s-meta .nudged")).toHaveText(" · Toque hoy");
  await expect(accesos.locator(".chat-bar")).toContainText("· 3"); // el toque no cuenta como mensaje
});

test("retirar solo mientras sigue en Recibidos: regresa arriba de mi Por hacer", async ({ page }) => {
  await abrirEnviados(page);
  await fila(page, "Enviar accesos del pixel").locator(".s-top").click();
  await expect(fila(page, "Enviar accesos del pixel").getByRole("button", { name: /Retirar/ })).toHaveCount(0); // ya está en Hoy

  await fila(page, "Agendar llamada de seguimiento").locator(".s-top").click();
  await fila(page, "Agendar llamada de seguimiento").getByRole("button", { name: "Retirar y regresarlo a mi tablero" }).click();
  await expect(aviso(page)).toContainText("Regresó a tu Por hacer");
  await expect(fila(page, "Agendar llamada de seguimiento")).toHaveCount(0);
  await panel(page).getByRole("button", { name: "Listo", exact: true }).click();
  expect((await titulos(page, "todo"))[0]).toBe("Agendar llamada de seguimiento con el hotel");
  await expect(ficha(page, "Agendar llamada de seguimiento").locator(".avatar")).toHaveCount(0); // sin remitente
});

test("eliminar lo enviado mientras sigue en Recibidos: pregunta, y no regresa a mi tablero (decisión 117)", async ({ page }) => {
  await abrirEnviados(page);
  const llamada = fila(page, "Agendar llamada de seguimiento");
  await llamada.locator(".s-top").click();
  await llamada.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(llamada.locator(".s-confirm")).toContainText("No se puede deshacer");
  await llamada.getByRole("button", { name: "Cancelar" }).click();
  await expect(llamada).toHaveCount(1);
  await llamada.getByRole("button", { name: "Eliminar", exact: true }).click();
  await llamada.locator(".s-confirm").getByRole("button", { name: "Eliminar" }).click();
  await expect(aviso(page)).toContainText("Se eliminó");
  await expect(fila(page, "Agendar llamada de seguimiento")).toHaveCount(0);
  await panel(page).getByRole("button", { name: "Listo", exact: true }).click();
  expect(await titulos(page, "todo")).not.toContain("Agendar llamada de seguimiento con el hotel");
});

test("buscar en Enviados: por título o por persona, sin acentos (decisión 117)", async ({ page }) => {
  await abrirEnviados(page);
  const buscar = panel(page).getByLabel("Buscar en enviados");
  await buscar.fill("sofia");
  await expect(panel(page).locator(".sent-row")).toHaveCount(1);
  await expect(fila(page, "Probar el flujo")).toHaveCount(1);
  await buscar.fill("no existe");
  await expect(panel(page).locator(".sent-empty")).toHaveText("Nada con esa búsqueda.");
  await buscar.press("Escape");
  await expect(buscar).toHaveValue("");
  await expect(panel(page)).toBeVisible();
});

test("la conversación completa se abre aparte", async ({ page }) => {
  await ficha(page, "Aprobar el presupuesto").click();
  await hoja(page).getByRole("button", { name: "Abrir la conversación completa" }).click();
  const completa = page.locator("dialog.chat-dlg");
  await expect(completa.locator(".chat-kicker")).toHaveText("Conversación con Diego Lara");
  await expect(completa.locator(".chat-title")).toHaveText("Aprobar el presupuesto de pauta de diciembre");
  await completa.getByRole("button", { name: "Cerrar la conversación" }).click();
  await expect(completa).toHaveCount(0);
  await expect(hoja(page)).toBeVisible();
  await expect(columna(page, "inbox")).toBeVisible();
});

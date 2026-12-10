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
  // Paquete 2: quién la mandó va entre los tres datos de arriba.
  await expect(hoja(page).locator(".facts .fact").nth(2)).toHaveText(/De\s*Diego/);
  await expect(hoja(page).locator(".urge-note")).toHaveText("Diego te dio un toque: esto urge.");
  await expect(hoja(page).locator(".chat-bar")).toContainText("Conversación con Diego · 1");
  await expect(hoja(page).locator(".msg")).toContainText("Es para arrancar el lunes");
  await expect(hoja(page).locator(".msg-sys")).toContainText("Diego dio un toque: esto urge · hoy 8:50");
  await expect(hoja(page).getByLabel("Enviar a")).toHaveCount(0); // una recibida no se reenvía
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)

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

test("enviar con «Enviar a»: deja mi tablero, «Enviado a Ana Ríos» con «Ver» y aparece en Enviados sin acomodar", async ({ page }) => {
  const titulo = "Definir oferta de enero: garantía y bonos";
  await ficha(page, titulo).click();
  await hoja(page).locator("summary", { hasText: "Más detalles" }).click();
  await hoja(page).getByLabel("Enviar a").selectOption({ label: "Ana Ríos" });
  await expect(hoja(page).getByRole("button", { name: "Enviar" })).toBeVisible();
  // Paquete 1, punto 2: al enviar, la columna ya no se puede cambiar (entra a Recibidos de Ana).
  await expect(hoja(page).locator(".kicker")).toBeDisabled();
  await hoja(page).getByRole("button", { name: "Enviar" }).click();

  await expect(ficha(page, titulo)).toHaveCount(0);
  await expect(aviso(page)).toContainText("Enviado a Ana Ríos");
  await aviso(page).getByRole("button", { name: "Ver" }).click();
  await expect(panel(page).locator(".sent-who-on .who-name")).toHaveText("Ana");
  await expect(fila(page, titulo).locator(".sx-dot")).toHaveClass(/hollow/); // sigue en Recibidos
  await expect(fila(page, titulo).locator(".s-meta")).toHaveText("Enviado hoy");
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
  await expect(panel(page).locator(".sent-sum")).toHaveText("1 de 6 resueltos");
  await expect(panel(page).getByLabel("Abiertos")).toBeChecked();
  await expect(panel(page).locator(".sx-person")).toHaveText([/Ana Ríos\s*1 sin acomodar\s*0 de 2/, /Diego Lara\s*1 en marcha\s*1 de 2/, /Sofía Méndez/, /Luis Peña/]);
  // «Te toca» (la respuesta de Ana sin leer) va arriba, plegada, y no se repite en su persona.
  await expect(panel(page).locator(".sx-turn-h")).toHaveText(/Te toca\s*1/);
  await expect(panel(page).locator(".sx-turn-h")).toHaveAttribute("aria-expanded", "false");
  await expect(fila(page, "Enviar accesos del pixel")).toHaveCount(0);
  await panel(page).locator(".sx-turn-h").click();
  await expect(panel(page).locator(".sx-turn .sent-row .s-meta")).toHaveText("Ana · Te escribió · Hoy · enviado hace 3 días");
  await expect(fila(page, "Reporte de leads")).toHaveCount(0); // está en Hecho
  await expect(fila(page, "Agendar llamada").locator(".s-meta")).not.toHaveClass(/is-late/); // sin rojo (decisión 165)
  await expect(fila(page, "Agendar llamada").locator(".s-meta")).toHaveText("Sin acomodar · enviado hace 3 días");

  await panel(page).locator("label", { hasText: "Hechos" }).click();
  await expect(fila(page, "Reporte de leads").locator(".s-meta")).toHaveText("Cambió · Hecho ayer");
  await panel(page).locator("label", { hasText: "Todos" }).click();
  await expect(panel(page).locator(".sent-row")).toHaveCount(6); // con «Te toca» desplegada

  // Las personas se eligen detrás del icono.
  await panel(page).getByRole("button", { name: "Elegir de quién ver" }).click();
  await panel(page).getByRole("menuitemradio", { name: "Diego Lara" }).click();
  // Al elegir, la lista se recoge y queda el nombre con su × para quitar el filtro.
  await expect(panel(page).getByRole("menu")).toHaveCount(0);
  await expect(panel(page).locator(".who-name")).toHaveText("Diego");
  await expect(panel(page).locator(".sent-row")).toHaveCount(2);
  await panel(page).getByRole("button", { name: "Quitar el filtro de persona" }).click();
  await expect(panel(page).locator(".sent-row")).toHaveCount(6);
  // Abrir y picar fuera, sin elegir: se recoge sola y no filtra.
  await panel(page).getByRole("button", { name: "Elegir de quién ver" }).click();
  await panel(page).locator(".fs-title").click();
  await expect(panel(page).getByRole("menu")).toHaveCount(0);
  await expect(panel(page).locator(".sent-row")).toHaveCount(6);
});

test("conversación desde Enviados: 1 sin leer → al abrirla 0; responder; un toque por día con su línea", async ({ page }) => {
  await abrirEnviados(page);
  await panel(page).locator(".sx-turn-h").click(); // trae una respuesta sin leer: está en «Te toca»
  const accesos = fila(page, "Enviar accesos del pixel");
  await expect(accesos.locator(".cmt.unread")).toHaveText("1");
  await accesos.locator(".s-top").click();
  await expect(accesos.locator(".chat-bar")).toContainText("Conversación con Ana · 2");
  await expect(accesos.locator(".cmt.unread")).toHaveCount(0);
  // Ya leída, no brinca a media lectura: sigue en «Te toca» mientras esté abierta.
  await expect(panel(page).locator(".sx-turn .sent-row")).toHaveCount(1);

  await accesos.getByPlaceholder("Escríbele a Ana…").fill("Gracias, avísame cuando quede");
  await accesos.getByRole("button", { name: "Enviar comentario" }).click();
  await expect(accesos.locator(".msg.mine").last()).toContainText("Gracias, avísame cuando quede");

  await accesos.getByRole("button", { name: "Dar un toque: esto urge" }).click();
  await expect(accesos.getByRole("alertdialog", { name: "Confirmar toque" }).locator("span")).toHaveText("¿Darle un toque a Ana? Le avisa que urge.");
  await accesos.getByRole("button", { name: "Dar toque", exact: true }).click();
  await expect(accesos.getByRole("button", { name: "Toque enviado hoy" })).toBeDisabled();
  await expect(accesos.locator(".msg-sys")).toContainText("Diste un toque: esto urge · hoy");
  await expect(accesos.locator(".s-meta .nudged")).toHaveText(" · Toque hoy");
  await expect(accesos.locator(".chat-bar")).toContainText("· 3"); // el toque no cuenta como mensaje
});

test("retirar solo mientras sigue en Recibidos: regresa arriba de mi Por hacer", async ({ page }) => {
  await abrirEnviados(page);
  await panel(page).locator(".sx-turn-h").click();
  await fila(page, "Enviar accesos del pixel").locator(".s-top").click();
  await expect(fila(page, "Enviar accesos del pixel").getByRole("button", { name: /Retirar/ })).toHaveCount(0); // ya está en Hoy

  await fila(page, "Agendar llamada de seguimiento").locator(".s-top").click();
  await fila(page, "Agendar llamada de seguimiento").getByRole("button", { name: "Retirar y regresarlo a mi tablero" }).click();
  await fila(page, "Agendar llamada de seguimiento").getByRole("button", { name: "Retirar", exact: true }).click();
  await expect(aviso(page)).toContainText("Regresó a tu Por hacer");
  await expect(fila(page, "Agendar llamada de seguimiento")).toHaveCount(0);
  await page.keyboard.press("Escape"); // en escritorio ya no hay palomita (decisión 187)
  expect((await titulos(page, "todo"))[0]).toBe("Agendar llamada de seguimiento con el hotel");
  await expect(ficha(page, "Agendar llamada de seguimiento").locator(".avatar")).toHaveCount(0); // sin remitente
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

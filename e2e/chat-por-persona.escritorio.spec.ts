// Prototipo del chat por persona (solo /prueba?chat=persona).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { abrirTablero } from "./ayudas";

test("un hilo por persona: se lee, se contesta sobre su pendiente o suelto, y nada desaparece", async ({ page }) => {
  await abrirTablero(page, "?chat=persona");
  await expect(page.locator(".btn-chats .n")).toHaveText("4");
  await page.locator(".btn-chats").click();
  const chat = page.getByRole("region", { name: "Chat", exact: true });
  // Abre con la plática más reciente y la deja leída.
  await expect(chat.getByRole("heading")).toHaveText("Ana Ríos");
  await expect(page.locator(".btn-chats .n")).toHaveText("2");
  await expect(chat.getByRole("log")).toContainText("Nuevos");

  // Diego: su estatus y su mensaje, de dos pendientes, en el mismo hilo.
  await chat.getByRole("button", { name: /Diego/ }).click();
  const hilo = chat.getByRole("log");
  const tema = (titulo: string) => hilo.getByRole("group", { name: `Sobre ${titulo}` });
  await expect(tema("Actualizar copy de los anuncios de diciembre")).toContainText("Listo el borrador; falta tu visto bueno");
  await expect(hilo).toContainText("Es para arrancar el lunes");
  await expect(page.locator(".btn-chats .n")).toHaveCount(0);

  // Al contestar cita lo último de lo que se habló; con la equis, va sin pendiente.
  const cita = chat.locator(".cp-sobre");
  await expect(cita).toHaveText("Aprobar el presupuesto de pauta de diciembre");
  const campo = chat.getByLabel("Comentario para Diego Lara");
  await campo.fill("Confirmado, arranca el lunes");
  await campo.press("Enter");
  // Lo seguido sobre lo mismo se junta en una sola tarjeta, con el título una vez.
  await expect(tema("Aprobar el presupuesto de pauta de diciembre")).toHaveCount(1);
  await expect(tema("Aprobar el presupuesto de pauta de diciembre").locator(".msg.mine")).toHaveText(/Confirmado, arranca el lunes/);
  await cita.getByRole("button", { name: "Quitar la cita del pendiente" }).click();
  await campo.fill("¿Comemos?");
  await campo.press("Enter");
  await expect(hilo.locator(".msg.mine")).toHaveCount(2);
  await expect(hilo.locator(".cp-tema", { hasText: "¿Comemos?" })).toHaveCount(0);
  // Y sigue suelta hasta que cite otra cosa.
  await expect(cita).toHaveCount(0);
  await hilo.getByRole("button", { name: "Responder sobre Actualizar copy de los anuncios de diciembre" }).click();
  await expect(cita).toHaveText("Actualizar copy de los anuncios de diciembre");
  await expect(campo).toBeFocused();

  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).include(".cp").analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

  // La cita lleva al pendiente, y ahí está solo lo de ese pendiente.
  await hilo.locator(".cp-cita", { hasText: "Aprobar el presupuesto" }).first().click();
  const hoja = page.locator("dialog.hoja.ficha[open]");
  await expect(hoja).toContainText("Confirmado, arranca el lunes");
  await expect(hoja).not.toContainText("¿Comemos?");
});

test("puedo escribirle a alguien con quien no he hablado; Esc cierra", async ({ page }) => {
  await abrirTablero(page, "?chat=persona");
  await page.locator(".btn-chats").click();
  const chat = page.getByRole("region", { name: "Chat", exact: true });
  await chat.getByRole("button", { name: /Luis/ }).click();
  await chat.getByLabel("Comentario para Luis Peña").fill("¿Cómo vas?");
  await chat.getByLabel("Comentario para Luis Peña").press("Enter");
  // Sube a la primera fila: es lo último que se dijo.
  await expect(chat.locator(".cp-p").first()).toContainText("Tú: ¿Cómo vas?");
  await page.keyboard.press("Escape");
  await expect(chat).toHaveCount(0);
});

test("con el «+» hablo de un pendiente que nadie ha mencionado; Esc cierra primero la lista", async ({ page }) => {
  await abrirTablero(page, "?chat=persona");
  await page.locator(".btn-chats").click();
  const chat = page.getByRole("region", { name: "Chat", exact: true });
  const mas = chat.getByRole("button", { name: "Hablar de un pendiente" });
  await mas.click();
  await page.keyboard.press("Escape");
  await expect(chat.locator(".cp-lista")).toHaveCount(0);
  await expect(chat).toBeVisible();
  await mas.click();
  // Cada pendiente trae lo último que se dijo de él.
  await expect(chat.locator(".cp-lista button").first()).toHaveText(/Enviar accesos del pixel al cliente nuevo.*Hoy queda/);
  await chat.getByRole("group", { name: "Pendientes con Ana" }).getByRole("button", { name: "Agendar llamada de seguimiento con el hotel" }).click();
  await expect(chat.locator(".cp-sobre")).toHaveText("Agendar llamada de seguimiento con el hotel");
  const campo = chat.getByLabel("Comentario para Ana Ríos");
  await expect(campo).toBeFocused();
  await campo.fill("¿Ya hay fecha?");
  await campo.press("Enter");
  await expect(chat.getByRole("group", { name: "Sobre Agendar llamada de seguimiento con el hotel" })).toContainText("¿Ya hay fecha?");
});

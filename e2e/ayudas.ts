import { expect, type Locator, type Page } from "@playwright/test";
import type { ColumnaId } from "../src/lib/tablero/tipos";

/** Martes 1 de diciembre de 2026, 10:00 en Mérida (UTC−6). Misma hora para el tablero y el prototipo. */
export const AHORA = new Date("2026-12-01T16:00:00Z");

export async function abrirTablero(page: Page, consulta = "", cuando = AHORA) {
  await page.clock.setFixedTime(cuando);
  await page.goto(`/prueba${consulta}`);
  await expect(page.locator(".app")).toBeVisible();
}

export function columna(page: Page, col: ColumnaId): Locator {
  return page.locator(`#col-${col}`);
}

export function ficha(page: Page, titulo: string): Locator {
  return page.locator(".card:not(.ghost)", { hasText: titulo });
}

/** Títulos de una columna, de arriba a abajo. */
export async function titulos(page: Page, col: ColumnaId): Promise<string[]> {
  return columna(page, col).locator(".card:not(.is-source) .title").allTextContents();
}

export async function tableroCompleto(page: Page): Promise<Record<string, string[]>> {
  const cols: ColumnaId[] = ["inbox", "todo", "doing", "review", "done"];
  const salida: Record<string, string[]> = {};
  for (const c of cols) salida[c] = await titulos(page, c);
  return salida;
}

export function aviso(page: Page): Locator {
  return page.locator(".toast.show");
}

/** Arrastre con ratón: presiona en la ficha, pasa el umbral de 4 px y suelta en (x, y). */
export async function arrastrarConRaton(page: Page, origen: Locator, x: number, y: number) {
  const caja = (await origen.boundingBox())!;
  const x0 = caja.x + caja.width / 2;
  const y0 = caja.y + Math.min(caja.height / 2, 30);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move(x0 + 8, y0 + 8, { steps: 3 });
  await expect(page.locator(".ghost")).toBeVisible();
  await page.mouse.move(x, y, { steps: 20 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(page.locator(".ghost")).toHaveCount(0);
}

/** Debajo de la última ficha de una columna (o en su lista vacía). */
export async function alFinalDe(page: Page, col: ColumnaId): Promise<{ x: number; y: number }> {
  const lista = (await columna(page, col).locator(".list").boundingBox())!;
  const cartas = columna(page, col).locator(".card");
  const n = await cartas.count();
  if (!n) return { x: lista.x + lista.width / 2, y: lista.y + 40 };
  const ultima = (await cartas.nth(n - 1).boundingBox())!;
  return { x: lista.x + lista.width / 2, y: Math.min(ultima.y + ultima.height + 30, lista.y + lista.height - 10) };
}

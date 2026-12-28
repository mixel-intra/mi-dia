// Archivos hechos al momento para las pruebas de adjuntos: nada de binarios en el repo.
import type { Page } from "@playwright/test";

export type Hecho = { name: string; mimeType: string; buffer: Buffer };

/** Una foto con ruido (pesa como una de verdad), dibujada en el navegador. */
export async function foto(page: Page, name = "IMG_2041.jpg", ancho = 3000, alto = 2250): Promise<Hecho> {
  const b64 = await page.evaluate(
    ([w, h]) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d")!;
      const cielo = g.createLinearGradient(0, 0, 0, h);
      for (const [i, x] of ["#f7b267", "#f4845f", "#355070"].entries()) cielo.addColorStop(i / 2, x);
      g.fillStyle = cielo;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = `hsla(${(i * 37) % 360} 40% 50% / .16)`;
        g.fillRect((i * 7919) % w, (i * 104729) % h, 40, 40);
      }
      g.fillStyle = "#1d3557";
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += w / 8) g.lineTo(x, h * (0.62 + 0.16 * Math.sin(x)));
      g.lineTo(w, h);
      g.fill();
      return c.toDataURL("image/jpeg", 0.96).split(",")[1];
    },
    [ancho, alto],
  );
  return { name, mimeType: "image/jpeg", buffer: Buffer.from(b64, "base64") };
}

export function pdf(name = "Brief hotel.pdf"): Hecho {
  const dibujo = "BT /F1 30 Tf 60 700 Td (Brief de campana) Tj ET BT /F1 14 Tf 60 660 Td (Hotel Merida, enero) Tj ET 0.9 0.4 0.3 rg 60 420 470 200 re f";
  const partes = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
    `<</Length ${dibujo.length}>>stream\n${dibujo}\nendstream`,
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>",
  ];
  let s = "%PDF-1.4\n";
  const donde = partes.map((p, i) => {
    const d = s.length;
    s += `${i + 1} 0 obj${p}endobj\n`;
    return d;
  });
  const x = s.length;
  s += `xref\n0 6\n0000000000 65535 f \n${donde.map((d) => `${String(d).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return { name, mimeType: "application/pdf", buffer: Buffer.from(s, "latin1") };
}

export const hoja = (name = "Presupuesto enero.xlsx", peso = 48_000): Hecho => ({
  name,
  mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  buffer: Buffer.alloc(peso, 7),
});

/** Pegar o soltar: como lo haría la persona, con un archivo de verdad en el evento. */
export async function lanzar(page: Page, donde: string, evento: "paste" | "drop" | "dragenter", a: Hecho) {
  await page.locator(donde).first().evaluate(
    (el, { evento, name, mimeType, b64 }) => {
      const d = new DataTransfer();
      d.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], name, { type: mimeType }));
      el.dispatchEvent(
        evento === "paste" ? new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true }) : new DragEvent(evento, { dataTransfer: d, bubbles: true, cancelable: true }),
      );
    },
    { evento, name: a.name, mimeType: a.mimeType, b64: a.buffer.toString("base64") },
  );
}

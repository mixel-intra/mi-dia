import { describe, expect, it } from "vitest";
import { debajoDeSorpresa, leerFechas, marcaDe, pasoDe, sorpresaDe, tituloDeSorpresa } from "./sorpresas";
import { invitado, obra, persona } from "@/components/nuevo/pixeles";
import { leerMonito } from "./monito";

// docs/02, sección 55. Fechas inventadas.
const YO = { cumple: "03-06", entro: "2026-06-10" };

describe("55 · Cumpleaños y aniversario", () => {
  it("sale su día y espera hasta tres días", () => {
    expect(sorpresaDe(YO, "2027-06-09")).toBeNull();
    expect(sorpresaDe(YO, "2027-06-10")).toEqual({ tipo: "aniversario", dia: "2027-06-10", anos: 1, tarde: 0 });
    expect(sorpresaDe(YO, "2027-06-13")).toMatchObject({ anos: 1, tarde: 3 });
    expect(sorpresaDe(YO, "2027-06-14")).toBeNull();
    expect(sorpresaDe({ entro: "2024-12-30" }, "2027-01-01")).toMatchObject({ dia: "2026-12-30", anos: 2, tarde: 2 });
  });

  it("el día que entraste todavía no es aniversario", () => {
    expect(sorpresaDe(YO, "2026-06-10")).toBeNull();
    expect(sorpresaDe(null, "2027-06-10")).toBeNull();
  });

  it("dice lo que toca, también si se abre tarde", () => {
    const s = (hoy: string) => sorpresaDe(YO, hoy)!;
    expect(tituloDeSorpresa(s("2027-06-10"), "Ana")).toBe("1 año en intra");
    expect(tituloDeSorpresa(s("2029-06-10"), "Ana")).toBe("3 años en intra");
    expect(tituloDeSorpresa(s("2027-03-06"), "Ana")).toBe("Feliz cumpleaños, Ana");
    expect(tituloDeSorpresa(s("2027-03-08"), "Ana")).toBe("Feliz cumpleaños atrasado, Ana");
    expect(debajoDeSorpresa(s("2027-03-08"), "2027-03-08")).toBe("Fue el sábado, pero te guardamos pastel");
    expect(debajoDeSorpresa(s("2027-03-07"), "2027-03-07")).toBe("Fue ayer, pero te guardamos pastel");
  });

  it("abierta se queda ese día; quitada ya no sale; la del otro año sí", () => {
    const s = sorpresaDe(YO, "2027-06-10")!;
    expect(pasoDe(s, null, "2027-06-10")).toBe("llega");
    expect(pasoDe(s, marcaDe(s, "queda", "2027-06-10"), "2027-06-10")).toBe("queda");
    expect(pasoDe(s, marcaDe(s, "queda", "2027-06-10"), "2027-06-11")).toBe("nada");
    expect(pasoDe(s, marcaDe(s, "nada", "2027-06-10"), "2027-06-10")).toBe("nada");
    expect(pasoDe(sorpresaDe(YO, "2028-06-10")!, marcaDe(s, "nada", "2027-06-10"), "2028-06-10")).toBe("llega");
  });

  it("del secreto solo sale lo mío, y si viene mal no falla", () => {
    const secreto = Buffer.from(JSON.stringify({ "ana@intralabs.ai": { ...YO, nina: true }, "lu@intralabs.ai": { cumple: "mañana" } })).toString("base64");
    expect(leerFechas(secreto, "Ana@intralabs.ai")).toEqual({ ...YO, nina: true });
    expect(leerFechas(secreto, "lu@intralabs.ai")).toEqual({ nina: false });
    expect(leerFechas(secreto, "otra@intralabs.ai")).toBeNull();
    expect(leerFechas("no es json", "ana@intralabs.ai")).toBeNull();
    expect(leerFechas(undefined, "ana@intralabs.ai")).toBeNull();
  });
});

describe("55 · salgo yo, con mi avatar", () => {
  const mio = leerMonito("3-3-10-1-8-0-0-0-7-9-1-0-2-1-0", "ana");
  it("el que elegí llega con lo suyo y en la obra lleva casco", () => {
    expect(persona(mio, 4)).toContain("#b27a52");
    expect(persona(mio, 4)).not.toBe(persona(true, 4));
    expect(obra(1, mio)).toContain("#dda32c");
    expect(invitado(mio)).toContain('class="pie2"');
  });
  it("lo que traigo en la mano no se encima en el regalo", () => {
    expect(persona(mio, 4)).toContain('width="48"');
    expect(persona(leerMonito("0-1-0-0-0-0-0-0-0-0-0-0-0-0-0", "ana"), 4)).toContain('width="40"');
  });
});

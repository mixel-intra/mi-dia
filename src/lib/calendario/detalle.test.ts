import { describe, expect, it } from "vitest";
import { detalleDe, enTexto } from "./detalle";
import { aEventos, type EventoGoogle } from "./juntas";

// docs/02, sección 54.
const junta = (c: Partial<EventoGoogle> = {}): EventoGoogle => ({ id: "a", summary: "Junta", start: { dateTime: "2026-12-30T12:00:00-06:00" }, end: { dateTime: "2026-12-30T13:00:00-06:00" }, ...c });

describe("La descripción de una junta, en texto", () => {
  it("conserva renglones, listas y ligas; lo demás del formato se va", () => {
    expect(enTexto("<p>Hola,&nbsp;<b>equipo</b></p>Temas:<ul><li>Ventas &amp; metas</li><li>Cierre</li></ul>Fin<br>")).toBe("Hola, equipo\nTemas:\n• Ventas & metas\n• Cierre\nFin");
    expect(enTexto("Uno\r\n\r\n\r\n\r\nDos")).toBe("Uno\n\nDos");
  });

  it("la liga con nombre lleva los dos; si dicen lo mismo, una", () => {
    expect(enTexto('<a href="https://ejemplo.mx/doc?a=1&amp;b=2" target="_blank">Presupuesto</a>')).toBe("Presupuesto: https://ejemplo.mx/doc?a=1&b=2");
    expect(enTexto('<a href="https://ejemplo.mx/">ejemplo.mx</a>')).toBe("https://ejemplo.mx/");
    expect(enTexto('<a href="https://www.google.com/url?q=https://ejemplo.mx/x&amp;sa=D">https://ejemplo.mx/x</a>')).toBe("https://ejemplo.mx/x");
    expect(enTexto('<a href="javascript:alert(1)">Pícale</a>')).toBe("Pícale");
  });

  it("la invitación de Teams se lee sin sus rayas y con su liga", () => {
    expect(enTexto("\n________________________________________\nReunión de Microsoft Teams\n¿Necesitas ayuda?<https://aka.ms/x?omkt=es-MX> | Código: Y5\n____________\n")).toBe("Reunión de Microsoft Teams\n¿Necesitas ayuda? https://aka.ms/x?omkt=es-MX  | Código: Y5");
  });

  it("lo que no es formato se queda: comparar números o escribir un correo entre picos", () => {
    expect(enTexto("Si a < b y c > d, avisar a Ana <ana@ejemplo.mx>")).toBe("Si a < b y c > d, avisar a Ana <ana@ejemplo.mx>");
    expect(enTexto("&lt;b&gt;tal cual&lt;/b&gt; &noexiste; &#8226; &#x2022;")).toBe("<b>tal cual</b> &noexiste; • •");
  });
});

describe("El detalle de una junta", () => {
  it("si Google no dice nada más, no hay detalle", () => {
    expect(detalleDe(junta())).toBeUndefined();
    expect(detalleDe(junta({ location: " ", description: "<br>", attendees: [{ self: true, email: "yo@ejemplo.mx" }], organizer: { self: true } }))).toBeUndefined();
  });

  it("invitados: primero quien organiza, luego quien va; las salas no salen", () => {
    const d = detalleDe(
      junta({
        attendees: [
          { email: "no@ejemplo.mx", responseStatus: "declined", comment: " Estoy de viaje " },
          { email: "yo@ejemplo.mx", self: true, responseStatus: "needsAction" },
          { email: "beto@ejemplo.mx", displayName: "Beto", responseStatus: "accepted", optional: true },
          { email: "ana@ejemplo.mx", displayName: "Ana", organizer: true, responseStatus: "accepted" },
          { email: "sala@resource.calendar.google.com", displayName: "Sala 1", resource: true },
        ],
        organizer: { email: "ana@ejemplo.mx", displayName: "Ana" },
      }),
    )!;
    expect(d.organiza).toBe("Ana");
    expect(d.invitados).toEqual([
      { nombre: "Ana", correo: "ana@ejemplo.mx", va: "si", organiza: true },
      { nombre: "Beto", correo: "beto@ejemplo.mx", va: "si", opcional: true },
      { nombre: "yo@ejemplo.mx", va: "sin", yo: true },
      { nombre: "no@ejemplo.mx", va: "no", dice: "Estoy de viaje" },
    ]);
  });

  it("a una junta enorme le caben 60 invitados y dice cuántos faltan", () => {
    const d = detalleDe(junta({ attendees: Array.from({ length: 75 }, (_, i) => ({ email: `p${i}@ejemplo.mx` })) }))!;
    expect([d.invitados!.length, d.faltan]).toEqual([60, 15]);
  });

  it("teléfono con su PIN, clave, archivos, avisos y cómo está marcada", () => {
    expect(
      detalleDe(
        junta({
          location: " Sala 2 ",
          visibility: "private",
          status: "tentative",
          recurringEventId: "madre",
          conferenceData: { entryPoints: [{ entryPointType: "video", uri: "https://zoom.us/j/1", passcode: "77" }, { entryPointType: "phone", uri: "tel:+525512345678", label: "+52 55 1234 5678", pin: "991" }] },
          attachments: [{ title: "Propuesta", fileUrl: "https://drive.google.com/x" }, { title: "Rara", fileUrl: "javascript:alert(1)" }],
          reminders: { useDefault: false, overrides: [{ minutes: 60 }, { minutes: 10 }, { method: "email", minutes: 10 }] },
        }),
      ),
    ).toEqual({
      lugar: "Sala 2",
      privada: true,
      porConfirmar: true,
      repite: true,
      clave: "77",
      telefono: { dice: "+52 55 1234 5678", marcar: "tel:+525512345678", pin: "991" },
      archivos: [{ nombre: "Propuesta", url: "https://drive.google.com/x" }],
      avisos: [10, 60],
    });
  });

  it("los avisos de siempre son los del calendario; lo de todo el día no los dice", () => {
    expect(detalleDe(junta({ reminders: { useDefault: true } }), [30, 10])).toEqual({ avisos: [10, 30] });
    expect(detalleDe(junta({ start: { date: "2026-12-30" }, end: { date: "2026-12-31" }, reminders: { useDefault: true } }), [30])).toBeUndefined();
  });

  it("un día festivo no lo organiza nadie", () => {
    expect(detalleDe(junta({ organizer: { email: "es.mexican#holiday@group.v.calendar.google.com", displayName: "Días festivos" } }))).toBeUndefined();
  });

  it("la que dura varios días dice de cuándo a cuándo en cada uno", () => {
    const l = aEventos(junta({ start: { dateTime: "2026-12-30T22:00:00-06:00" }, end: { dateTime: "2027-01-01T09:00:00-06:00" } }), { id: "c", color: "#7db7ff" }, "America/Merida");
    expect(l).toHaveLength(3);
    for (const e of l) expect(e.detalle).toEqual({ dura: { del: "2026-12-30", de: 1320, al: "2027-01-01", a: 540 } });
  });
});

import { describe, expect, it } from "vitest";
import { citasDe } from "./citas";
import { MARCA, type EventoGoogle } from "./juntas";

const e = (x: Partial<EventoGoogle> = {}): EventoGoogle => ({
  id: "a1", iCalUID: "a1@google.com", created: "2027-01-02T15:00:00Z", summary: "Arranque",
  organizer: { email: "ana@intralabs.ai" }, creator: { email: "ana@intralabs.ai" },
  attendees: [{ email: "ana@intralabs.ai", responseStatus: "accepted" }, { email: "lu@intralabs.ai", responseStatus: "needsAction" }],
  start: { dateTime: "2027-01-04T10:00:00-06:00" }, end: { dateTime: "2027-01-04T11:00:00-06:00" }, ...x,
});

describe("66 · Citas que se avisan en el chat", () => {
  it("toma quién invita, a quién, cuándo y si se repite", () => {
    expect(citasDe([e({ recurrence: ["RRULE:FREQ=WEEKLY"] })])).toMatchObject([{ uid: "a1@google.com", organiza: "ana@intralabs.ai", invitados: ["ana@intralabs.ai", "lu@intralabs.ai"], titulo: "Arranque", todo: false, repite: true, voy: false }]);
  });
  it("de todo el día va al mediodía UTC: ninguna zona la mueve de día", () => {
    expect(citasDe([e({ start: { date: "2027-01-04" }, end: { date: "2027-01-05" } })])).toMatchObject([{ todo: true, inicia: "2027-01-04T12:00:00Z" }]);
  });
  it("me invitaron con otro de mis correos", () => {
    expect(citasDe([e({ attendees: [{ email: "lu@gmail.com", self: true }] })])).toMatchObject([{ voy: true }]);
    expect(citasDe([e({ organizer: { email: "ana@intralabs.ai", self: true }, attendees: [{ email: "ana@intralabs.ai", self: true }] })])).toMatchObject([{ voy: false }]);
  });
  it("no cuentan: sin invitados, lo apartado, una fecha suelta de una serie, fuera de la oficina ni a quien dijo que no", () => {
    expect(citasDe([e({ attendees: undefined }), e({ extendedProperties: { private: { [MARCA]: "x" } } }), e({ recurringEventId: "z" }), e({ eventType: "outOfOffice" })])).toEqual([]);
    expect(citasDe([e({ attendees: [{ email: "lu@intralabs.ai", responseStatus: "declined" }, { email: "sala@resource", resource: true }] })])).toEqual([]);
  });
  it("de una cancelada basta el id", () => {
    expect(citasDe([{ id: "a1", status: "cancelled" }])).toEqual([{ uid: "a1@google.com", cancelada: true }]);
  });
});

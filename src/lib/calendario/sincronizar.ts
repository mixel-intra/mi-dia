import "server-only";

// Que Mi día y Google digan lo mismo de lo que aparté (docs/02, sección 54). Se puede correr dos veces
// a la vez, desde el teléfono y la compu: cada cambio en la base solo entra si nadie lo movió antes.

import { randomUUID } from "node:crypto";
import { ErrorDeGoogle, type Cliente } from "./google";
import { comoEnGoogle, comoEvento, planear, type Apartado, type EnGoogle } from "./juntas";

/** Lo que se guarda en la base. En las pruebas, en memoria. */
export interface Almacen {
  /** Aparta el lugar del evento antes de crearlo. Falso si alguien más ya lo hizo. */
  reclamar(b: Apartado, eventoId: string, cuentaId: string): Promise<boolean>;
  /** Google ya tiene esta hora (si no cambió mientras tanto). */
  confirmar(b: Apartado): Promise<void>;
  /** Google no lo quiso: se olvida su evento y la siguiente vez se intenta con otro. */
  olvidar(b: Apartado): Promise<void>;
  mover(b: Apartado, a: { dia: string; de: number; a: number }): Promise<void>;
  borrar(b: Apartado): Promise<void>;
  /** De estos eventos, los que siguen siendo de algo que aparté, como «cuenta/evento». */
  siguen(eventos: readonly string[]): Promise<readonly string[]>;
}

interface Contexto {
  uid: string;
  zona: string;
  hoy: string;
  ahora: number;
  /** Las cuentas que hoy responden. */
  clientes: ReadonlyMap<string, Cliente>;
  /** Dónde va lo nuevo; nulo si no hay o si perdió el permiso. */
  destino: string | null;
}

const lugar = (b: Apartado) => ({ dia: b.dia, de: b.de, a: b.a });

async function poner(b: Apartado, c: Contexto, almacen: Almacen): Promise<void> {
  const cuentaId = b.cuentaId ?? c.destino;
  const cliente = cuentaId ? c.clientes.get(cuentaId) : undefined;
  if (!cuentaId || !cliente || b.titulo === null) return;
  const nuevo = !b.cuentaId || !b.eventoId;
  const eventoId = b.eventoId ?? randomUUID().replaceAll("-", "");
  if (nuevo && !(await almacen.reclamar(b, eventoId, cuentaId))) return;
  const evento = comoEvento(b, b.titulo, c.zona, c.uid);
  const [primero, segundo] = nuevo ? [cliente.crear, cliente.cambiar] : [cliente.cambiar, cliente.crear];
  const puesto = { ...b, eventoId, cuentaId };
  try {
    await primero(eventoId, evento).catch((e: unknown) => {
      // 409: ya estaba. 404 y 410: ya no está. En los dos casos toca lo contrario.
      if (e instanceof ErrorDeGoogle && [404, 409, 410].includes(e.codigo)) return segundo(eventoId, evento);
      throw e;
    });
    await almacen.confirmar(puesto);
  } catch (e) {
    if (e instanceof ErrorDeGoogle && [400, 404, 409, 410].includes(e.codigo)) await almacen.olvidar(puesto);
    throw e;
  }
}

/** Deja iguales los dos lados. Si un cambio falla, los demás siguen: a la siguiente se reintenta. */
export async function sincronizar(apartados: readonly Apartado[], c: Contexto, almacen: Almacen): Promise<void> {
  const enGoogle = new Map<string, EnGoogle[]>(
    await Promise.all([...c.clientes].map(async ([id, cliente]) => [id, (await cliente.mios(c.uid, c.hoy)).filter((e) => e.status !== "cancelled").map((e) => comoEnGoogle(e, c.zona))] as const)),
  );
  const plan = planear(apartados, enGoogle, c.hoy, c.ahora);
  // Lo que se apartó mientras se leía Google no sobra.
  const siguen = plan.sobran.length ? await almacen.siguen(plan.sobran.map((x) => x.eventoId)) : [];
  const hechos = await Promise.allSettled([
    ...plan.poner.map((b) => poner(b, c, almacen)),
    ...plan.mover.map(({ b, a }) => almacen.mover(b, a)),
    ...plan.soltar.map(async (b) => {
      await c.clientes.get(b.cuentaId!)!.quitar(b.eventoId!);
      await almacen.olvidar(b);
    }),
    ...plan.buscar.map(async (b) => {
      const e = await c.clientes.get(b.cuentaId!)!.uno(b.eventoId!);
      if (!e || e.status === "cancelled") return almacen.borrar(b);
      const { rato } = comoEnGoogle(e, c.zona);
      if (rato && JSON.stringify(rato) !== JSON.stringify(lugar(b))) return almacen.mover(b, rato);
    }),
    ...plan.sobran.filter((x) => !siguen.includes(`${x.cuentaId}/${x.eventoId}`)).map((x) => c.clientes.get(x.cuentaId)!.quitar(x.eventoId)),
  ]);
  for (const h of hechos) if (h.status === "rejected") console.error("No se pudo sincronizar un tiempo apartado:", h.reason);
}

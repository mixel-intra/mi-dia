import "server-only";

// Las cuentas conectadas de cada quien y lo que sale de ellas (docs/02, sección 54). Todo va con la
// sesión de la persona: la base solo le deja ver lo suyo.

import type { Agenda } from "@/lib/tablero/calendario";
import type { Sesion } from "@/lib/tablero/nucleo";
import { cargarApartados } from "@/lib/tablero/nucleo-delegar";
import { hoy as hoyEn, minutosDelDia, ZONA_DEL_EQUIPO } from "@/lib/tiempo/tiempo";
import { cifrar, descifrar } from "./cifrado";
import { clienteGoogle, ErrorDeGoogle, revocar, SinPermiso, type Cliente, type Credenciales } from "./google";
import { citasDe, DIAS_DE_CITAS } from "./citas";
import { aEventos, esMio, legible, sinRepetir, type Apartado } from "./juntas";
import { sincronizar, type Almacen } from "./sincronizar";

interface FilaCuenta {
  id: string;
  email: string;
  secret: string;
  broken: boolean;
  focus_at: string | null;
}

function falla(que: string, error: { message: string } | null): void {
  if (error) throw new Error(`No se pudo ${que}: ${error.message}`);
}

async function cuentasDe({ supabase }: Sesion): Promise<FilaCuenta[]> {
  const { data, error } = await supabase.from("calendar_accounts").select("id,email,secret,broken,focus_at").order("created_at").order("id").returns<FilaCuenta[]>();
  falla("leer tus calendarios", error);
  return data ?? [];
}

/** La que elegí al último; si no, la primera que conecté. */
const dondeGuarda = (cuentas: readonly FilaCuenta[]) => cuentas.filter((c) => c.focus_at).sort((a, b) => (a.focus_at! < b.focus_at! ? 1 : -1))[0] ?? cuentas[0];

/** Guarda la cuenta que se acaba de conectar; si ya estaba, le renueva el permiso. */
export async function conectar({ supabase, uid }: Sesion, c: Credenciales, permiso: string): Promise<void> {
  const correo = (await clienteGoogle(c, permiso).calendarios()).find((x) => x.primary)?.id;
  if (!correo) throw new Error("La cuenta no tiene calendario principal");
  const { error } = await supabase.from("calendar_accounts").upsert({ user_id: uid, provider: "google", email: correo, secret: cifrar(permiso, uid, c.secreto), broken: false }, { onConflict: "user_id,provider,email" });
  falla("conectar el calendario", error);
}

/** Le devuelve el permiso a Google y la olvida. Lo que ya se guardó en ese calendario ahí se queda. */
export async function desconectar(s: Sesion, c: Credenciales, id: string): Promise<void> {
  const cuenta = (await cuentasDe(s)).find((x) => x.id === id);
  if (!cuenta) return;
  const { error } = await s.supabase.from("calendar_accounts").delete().eq("id", id).eq("user_id", s.uid);
  falla("quitar el calendario", error);
  const permiso = descifrar(cuenta.secret, s.uid, c.secreto);
  if (permiso) await revocar(permiso);
}

export async function guardarAqui({ supabase, uid }: Sesion, id: string): Promise<void> {
  const { error } = await supabase.from("calendar_accounts").update({ focus_at: new Date().toISOString() }).eq("id", id).eq("user_id", uid);
  falla("elegir el calendario", error);
}

interface FilaApartado {
  task_id: string;
  day: string;
  from_min: number;
  to_min: number;
  account_id: string | null;
  event_id: string | null;
  synced: boolean;
}

async function leerApartados({ supabase, uid }: Sesion): Promise<Apartado[]> {
  const { data, error } = await supabase.from("focus_blocks").select("task_id,day,from_min,to_min,account_id,event_id,synced").returns<FilaApartado[]>();
  falla("leer el tiempo apartado", error);
  if (!data?.length) return [];
  const ids = data.map((f) => f.task_id);
  const mias = await supabase.from("tasks").select("id,title").in("id", ids).eq("owner_id", uid).neq("col", "done").is("archived_at", null).returns<{ id: string; title: string }[]>();
  falla("leer los pendientes", mias.error);
  const titulos = new Map((mias.data ?? []).map((t) => [t.id, t.title]));
  return data.map((f) => ({ fichaId: f.task_id, dia: f.day, de: f.from_min, a: f.to_min, cuentaId: f.account_id, eventoId: f.event_id, listo: f.synced, titulo: titulos.get(f.task_id) ?? null }));
}

function almacenDe({ supabase, uid }: Sesion): Almacen {
  const fila = (b: Apartado, c: Partial<FilaApartado>) => supabase.from("focus_blocks").update(c).eq("task_id", b.fichaId).eq("user_id", uid);
  const rato = (b: Apartado) => ({ day: b.dia, from_min: b.de, to_min: b.a });
  return {
    async reclamar(b, eventoId, cuentaId) {
      const { data, error } = await fila(b, { event_id: eventoId, account_id: cuentaId }).is("account_id", null).select("task_id");
      falla("apartar el evento", error);
      return (data ?? []).length > 0;
    },
    async confirmar(b) {
      falla("confirmar el evento", (await fila(b, { synced: true }).eq("event_id", b.eventoId!).match(rato(b))).error);
    },
    async olvidar(b) {
      falla("olvidar el evento", (await fila(b, { event_id: null, account_id: null, synced: false }).eq("event_id", b.eventoId!)).error);
    },
    async mover(b, a) {
      falla("mover el tiempo apartado", (await fila(b, { day: a.dia, from_min: a.de, to_min: a.a }).eq("synced", true).match(rato(b))).error);
    },
    async borrar(b) {
      falla("quitar el tiempo apartado", (await supabase.from("focus_blocks").delete().eq("task_id", b.fichaId).eq("user_id", uid).eq("event_id", b.eventoId!).eq("synced", true).match(rato(b))).error);
    },
    async siguen(eventos) {
      const { data, error } = await supabase.from("focus_blocks").select("account_id,event_id").in("event_id", eventos).returns<{ account_id: string | null; event_id: string }[]>();
      falla("revisar el tiempo apartado", error);
      return (data ?? []).map((f) => `${f.account_id}/${f.event_id}`);
    },
  };
}

/**
 * Las citas recientes entre gente del equipo: cada invitado recibe la suya en el chat (docs/02, sección 66).
 * Regresa si hay alguna nueva. Si algo falla, el calendario se lee igual.
 */
export async function avisarCitas(s: Sesion, c: Credenciales | null): Promise<boolean> {
  if (!c) return false;
  const ahora = new Date();
  const desde = new Date(ahora.getTime() - DIAS_DE_CITAS * 86_400_000).toISOString();
  const leidas = await Promise.allSettled(
    (await cuentasDe(s)).filter((x) => !x.broken).map(async (x) => {
      const permiso = descifrar(x.secret, s.uid, c.secreto);
      return permiso ? clienteGoogle(c, permiso).recientes(desde, ahora.toISOString()) : [];
    }),
  );
  for (const l of leidas) if (l.status === "rejected") console.error("No se leyeron las citas recientes:", l.reason);
  const citas = citasDe(leidas.flatMap((l) => (l.status === "fulfilled" ? l.value : []))).slice(0, 300);
  if (!citas.length) return false;
  const { data, error } = await s.supabase.rpc("anotar_citas", { p_citas: citas });
  falla("avisar las citas", error);
  return Number(data) > 0;
}

/** Todo lo del calendario entre dos días, y de paso deja a Google y a Mi día de acuerdo en lo que aparté. */
export async function leerAgenda(s: Sesion, c: Credenciales | null, desde: string, hasta: string): Promise<Agenda> {
  const cuentas = c ? await cuentasDe(s) : [];
  const vacia: Agenda = { ofrece: c !== null, cuentas: [], calendarios: [], eventos: [], apartados: [] };
  if (!c || !cuentas.length) return { ...vacia, apartados: await cargarApartados(s) };

  // Primero la base y luego Google: así un cambio hecho en medio se nota y no se pisa.
  const [suZona, apartados] = await Promise.all([s.supabase.rpc("zona_horaria"), leerApartados(s)]);
  const zona = typeof suZona.data === "string" && suZona.data ? suZona.data : ZONA_DEL_EQUIPO;
  const clientes = new Map<string, Cliente>();
  const perdieron = new Set(cuentas.filter((x) => x.broken).map((x) => x.id));
  const seCayo = async (id: string) => {
    perdieron.add(id);
    clientes.delete(id);
    await s.supabase.from("calendar_accounts").update({ broken: true }).eq("id", id).eq("user_id", s.uid);
  };
  const leidas = await Promise.all(
    cuentas.map(async (cuenta) => {
      if (perdieron.has(cuenta.id)) return [];
      const permiso = descifrar(cuenta.secret, s.uid, c.secreto);
      if (!permiso) {
        await seCayo(cuenta.id);
        return [];
      }
      const cliente = clienteGoogle(c, permiso);
      try {
        // Los que tiene a la vista en Google Calendar, el suyo primero.
        const suyos = (await cliente.calendarios()).filter((x) => !x.deleted && (x.selected || x.primary)).sort((a, b) => Number(b.primary ?? false) - Number(a.primary ?? false));
        clientes.set(cuenta.id, cliente);
        return await Promise.all(
          suyos.map(async (x) => {
            const cal = { id: `${cuenta.id}/${x.id}`, nombre: x.primary && x.summary === cuenta.email && !x.summaryOverride ? cuenta.email : (x.summaryOverride ?? x.summary ?? x.id), color: legible(x.backgroundColor), soloOcupado: x.accessRole === "freeBusyReader", soloVer: x.accessRole === "reader" || x.accessRole === "freeBusyReader", avisos: (x.defaultReminders ?? []).map((r) => r.minutes ?? 0), ...(x.primary ? { principal: true as const } : {}) };
            const eventos = await cliente.eventos(x.id, desde, hasta).catch((e: unknown) => {
              // Un calendario ajeno que dejaron de compartir no se lleva a los demás.
              if (e instanceof ErrorDeGoogle && ["notFound", "forbidden"].includes(e.motivo)) return [];
              throw e;
            });
            return { cal, eventos: eventos.filter((e) => !esMio(e, s.uid)).map((e) => ({ e, cal })) };
          }),
        );
      } catch (e) {
        if (!(e instanceof SinPermiso)) throw e;
        await seCayo(cuenta.id);
        return [];
      }
    }),
  );
  const destino = dondeGuarda(cuentas);
  await sincronizar(apartados, { uid: s.uid, zona, hoy: hoyEn(zona), ahora: minutosDelDia(zona, new Date()), clientes, destino: clientes.has(destino.id) ? destino.id : null }, almacenDe(s)).catch((e) => console.error("No se pudo sincronizar el tiempo apartado:", e));

  const listas = leidas.flat();
  return {
    ofrece: true,
    cuentas: cuentas.map((x) => ({ id: x.id, correo: x.email, falla: perdieron.has(x.id), guarda: x.id === destino.id })),
    calendarios: listas.map(({ cal }) => ({ id: cal.id, nombre: cal.nombre, color: cal.color, ...(cal.principal ? { principal: true as const } : {}) })),
    eventos: sinRepetir(listas.flatMap((l) => l.eventos)).flatMap(({ e, cal }) => aEventos(e, cal, zona)).filter((e) => e.dia >= desde && e.dia <= hasta),
    apartados: await cargarApartados(s),
  };
}

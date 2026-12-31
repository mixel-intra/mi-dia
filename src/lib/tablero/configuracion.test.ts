// Paquete 1, puntos 12 y 13 (docs/02, sección 20): Configuración, archivo, buscador y atajos.

import { describe, expect, it } from "vitest";
import { estadoVigente, preguntaDelDia,
  ATAJOS,
  DIAS_ARCHIVO,
  ICONOS_ETIQUETA,
  PERFIL_INICIAL,
  TEXTO_TECLADO,
  avancePerfil,
  buscar,
  coincideEnviado,
  esDiasArchivo,
  esIconoEtiqueta,
  nombreEtiquetaNueva,
  porArchivarAMano,
  porArchivarSolas,
  rotuloBusqueda,
  subtituloPerfil,
  textoArchivadas,
  textoArchivadasSolas,
  textoDiaPerfil,
  textoDiasArchivo,
  textoSinResultados,
  type DondeBuscar, cuandoSeQuita
} from "./configuracion";
import type { Enviado } from "./delegar";
import { validarPerfil } from "./filas";
import type { ColumnaId, Ficha } from "./tipos";

const HOY = "2026-12-01";

function ficha(id: string, col: ColumnaId, extra: Partial<Ficha> = {}): Ficha {
  return {
    id,
    title: id,
    notes: "",
    col,
    position: 0,
    tagId: null,
    dueOn: null,
    sinceOn: HOY,
    sentBy: null,
    sentAt: null,
    isNew: false,
    prevCol: null,
    doneAt: null,
    doneOn: col === "done" ? HOY : null,
    statusText: "",
    statusAt: null,
    progress: null,
    progressOn: null,
    progressFrom: null,
    progressFromOn: null,
    recId: null,
    ...extra,
  } as Ficha;
}

function enviado(id: string, extra: Partial<Enviado> = {}): Enviado {
  return {
    id,
    para: "ana",
    title: id,
    col: "todo",
    sinceOn: HOY,
    doneOn: null,
    sentAt: "2026-11-30T16:00:00Z",
    statusText: "",
    statusAt: null,
    progress: null,
    mensajes: 0,
    noLeidos: 0,
    toqueDia: null,
    toqueActivo: false,
    vistoCol: null,
    pideOk: false,
    okAt: null,
    progressFrom: null,
    progressFromOn: null,
    tagId: null,
    ...extra,
  };
}

describe("perfil", () => {
  it("los días del archivo son 3, 7, 14, 30 o nunca; por defecto 7", () => {
    expect([...DIAS_ARCHIVO]).toEqual([3, 7, 14, 30, 0]);
    expect(PERFIL_INICIAL.archiveDays).toBe(7);
    expect(DIAS_ARCHIVO.map(textoDiasArchivo)).toEqual(["3 días", "7 días", "14 días", "30 días", "Nunca"]);
    expect(esDiasArchivo(14)).toBe(true);
    expect(esDiasArchivo(5)).toBe(false);
    expect(esDiasArchivo("7")).toBe(false);
  });

  it("debajo del nombre va el estado, si no el puesto, si no «Mi perfil»", () => {
    expect(subtituloPerfil({ ...PERFIL_INICIAL, role: "Dirección", status: "En juntas" })).toBe("En juntas");
    expect(subtituloPerfil({ ...PERFIL_INICIAL, role: "Dirección", status: "En juntas" }, false)).toBe("Dirección");
    expect(subtituloPerfil({ ...PERFIL_INICIAL, role: "Dirección" })).toBe("Dirección");
    expect(subtituloPerfil(PERFIL_INICIAL)).toBe("Mi perfil");
  });

  it("el estado dura lo que elegí, contando el día en que lo puse", () => {
    const en = (dias: number, hoy: string) => estadoVigente("En juntas", dias, "2026-12-29", hoy);
    expect(en(1, "2026-12-29")).toBe("En juntas");
    expect(en(1, "2026-12-30")).toBe("");
    expect(en(3, "2026-12-31")).toBe("En juntas");
    expect(en(3, "2027-01-01")).toBe("");
    expect(en(7, "2027-01-04")).toBe("En juntas");
    expect(en(7, "2027-01-05")).toBe("");
    expect(en(0, "2028-01-01")).toBe("En juntas");
    // Lo escrito antes de que hubiera duración se queda.
    expect(estadoVigente("En juntas", 0, null, "2028-01-01")).toBe("En juntas");
    expect(validarPerfil({ status: "Va", statusDays: 3 })).toEqual({ status: "Va", statusDays: 3 });
    expect(() => validarPerfil({ statusDays: 2 })).toThrow();
  });

  it("la pregunta cambia de un día a otro y vuelve", () => {
    expect(preguntaDelDia("2026-12-29")).not.toBe(preguntaDelDia("2026-12-30"));
    expect(preguntaDelDia("2026-12-29")).toBe(preguntaDelDia("2027-01-02"));
  });

  it("«Hoy llevas 1 de 6 · racha de 3 días.»", () => {
    expect(textoDiaPerfil({ planeadas: 6, hechas: 1 }, 3)).toBe("Hoy llevas 1 de 6 · racha de 3 días.");
    expect(textoDiaPerfil({ planeadas: 6, hechas: 1 }, 1)).toBe("Hoy llevas 1 de 6 · racha de 1 día.");
    expect(textoDiaPerfil(null, 0)).toBe("Hoy todavía no empiezas tu día · sin racha.");
  });

  it("el anillo de la foto es el avance del plan de hoy", () => {
    expect(avancePerfil({ planeadas: 4, hechas: 1 })).toBe(0.25);
    expect(avancePerfil({ planeadas: 2, hechas: 5 })).toBe(1);
    expect(avancePerfil({ planeadas: 0, hechas: 0 })).toBe(0);
    expect(avancePerfil(null)).toBe(0);
  });

  it("al guardar: recorta puesto (40) y estado (60), y rechaza días o fotos que no son", () => {
    expect(validarPerfil({ role: `  Dirección   General ${"x".repeat(60)}` }).role).toHaveLength(40);
    expect(validarPerfil({ status: "y".repeat(80) }).status).toHaveLength(60);
    expect(validarPerfil({ archiveDays: 30 })).toEqual({ archiveDays: 30 });
    expect(validarPerfil({ photo: null })).toEqual({ photo: null });
    expect(validarPerfil({ photo: "data:image/jpeg;base64,AAAA" }).photo).toBe("data:image/jpeg;base64,AAAA");
    expect(() => validarPerfil({ archiveDays: 5 })).toThrow();
    expect(() => validarPerfil({ photo: "https://ejemplo.com/foto.jpg" })).toThrow();
    expect(() => validarPerfil({ photo: `data:image/jpeg;base64,${"A".repeat(120000)}` })).toThrow();
    expect(() => validarPerfil({ role: 5 })).toThrow();
  });
});

describe("etiquetas", () => {
  it("los iconos: sin icono, ocho de línea y el de IA; nada más", () => {
    expect([...ICONOS_ETIQUETA]).toEqual(["", "coin", "user", "mega", "gear", "star", "bolt", "heart", "flag", "ai"]);
    expect(esIconoEtiqueta("star")).toBe(true);
    expect(esIconoEtiqueta("")).toBe(true);
    expect(esIconoEtiqueta("ai")).toBe(true);
    expect(esIconoEtiqueta("robot")).toBe(false);
  });

  it("una etiqueta nueva se llama «Etiqueta N», con el siguiente número libre", () => {
    const e = (name: string) => ({ id: name, name, color: "#000" });
    expect(nombreEtiquetaNueva([])).toBe("Etiqueta 1");
    expect(nombreEtiquetaNueva([e("Ventas"), e("Marketing")])).toBe("Etiqueta 3");
    expect(nombreEtiquetaNueva([e("Ventas"), e("etiqueta 3")])).toBe("Etiqueta 4");
  });
});

describe("archivo", () => {
  const fichas = [
    ficha("hoy", "done", { doneOn: HOY }),
    ficha("ayer", "done", { doneOn: "2026-11-30" }),
    ficha("hace-7", "done", { doneOn: "2026-11-24" }),
    ficha("hace-30", "done", { doneOn: "2026-11-01" }),
    ficha("abierta", "doing"),
  ];

  it("al abrir la app se archiva lo que lleva N días o más en Hecho", () => {
    expect(porArchivarSolas(fichas, HOY, 7).map((f) => f.id)).toEqual(["hace-7", "hace-30"]);
    expect(porArchivarSolas(fichas, HOY, 3).map((f) => f.id)).toEqual(["hace-7", "hace-30"]);
    expect(porArchivarSolas(fichas, HOY, 30).map((f) => f.id)).toEqual(["hace-30"]);
  });

  it("con «Nunca», nada se archiva solo", () => {
    expect(porArchivarSolas(fichas, HOY, 0)).toEqual([]);
  });

  it("a mano se archiva todo lo hecho menos lo cerrado hoy", () => {
    expect(porArchivarAMano(fichas, HOY).map((f) => f.id)).toEqual(["ayer", "hace-7", "hace-30"]);
    expect(porArchivarAMano([fichas[0], fichas[4]], HOY)).toEqual([]);
  });

  it("lo que cerré y espera el visto bueno de quien me lo envió no se archiva hasta que lo dé", () => {
    const espera = ficha("espera", "done", { doneOn: "2026-11-01", sentBy: "ana", pideOk: true, okAt: null });
    const conOk = ficha("con-ok", "done", { doneOn: "2026-11-01", sentBy: "ana", pideOk: true, okAt: "2026-11-02T10:00:00Z" });
    expect(porArchivarSolas([espera, conOk], HOY, 7).map((f) => f.id)).toEqual(["con-ok"]);
    expect(porArchivarAMano([espera, conOk], HOY).map((f) => f.id)).toEqual(["con-ok"]);
  });

  it("los avisos", () => {
    expect(textoArchivadas(1)).toBe("Se archivó 1. Búscalos con F.");
    expect(textoArchivadas(3)).toBe("Se archivaron 3. Búscalos con F.");
    expect(textoArchivadasSolas(1)).toBe("Se archivó 1 pendiente hecho.");
    expect(textoArchivadasSolas(2)).toBe("Se archivaron 2 pendientes hechos.");
  });
});

describe("buscador", () => {
  const donde: DondeBuscar = {
    fichas: [
      ficha("Cotizar el evento", "todo", { notes: "Pedir tres opciones de salón" }),
      ficha("Llamar al banco", "doing", { tagId: "fin" }),
      ficha("Revisar contrato", "inbox", { sentBy: "ana", statusText: "Falta la firma" }),
      ficha("Pagar nómina", "done"),
    ],
    enviados: [enviado("Reporte mensual", { para: "diego", tagId: "fin" }), enviado("Diseño del salón", { statusText: "Voy a la mitad" })],
    archivo: [ficha("Cerrar el salón de octubre", "done", { doneOn: "2026-10-30" })],
    etiqueta: (id) => (id === "fin" ? "Finanzas" : ""),
    persona: (id) => (id === "ana" ? "Ana Torres" : id === "diego" ? "Diego Ruiz" : ""),
  };
  const ids = (texto: string, modo?: "todo" | "archivo") =>
    buscar(texto, donde, modo).map((r) => `${r.tipo}:${r.tipo === "enviada" ? r.enviado.id : r.ficha.id}`);

  it("sin texto enseña lo que está en Hoy", () => {
    expect(ids("")).toEqual(["mia:Llamar al banco"]);
    expect(ids("   ")).toEqual(["mia:Llamar al banco"]);
  });

  it("busca en mi tablero, en lo enviado y en el archivo, en ese orden", () => {
    expect(ids("salón")).toEqual(["mia:Cotizar el evento", "enviada:Diseño del salón", "archivo:Cerrar el salón de octubre"]);
  });

  it("no distingue mayúsculas ni acentos", () => {
    expect(ids("SALON")).toEqual(ids("salón"));
    expect(ids("nomina")).toEqual(["mia:Pagar nómina"]);
  });

  it("en mi tablero: título, notas, estatus, mi etiqueta y quién la envió", () => {
    expect(ids("tres opciones")).toEqual(["mia:Cotizar el evento"]);
    expect(ids("firma")).toEqual(["mia:Revisar contrato"]);
    expect(ids("ana torres")).toEqual(["mia:Revisar contrato", "enviada:Diseño del salón"]);
    expect(ids("finanzas")).toEqual(["mia:Llamar al banco", "enviada:Reporte mensual"]);
  });

  it("en lo enviado: título, estatus, persona y mi etiqueta", () => {
    expect(ids("diego")).toEqual(["enviada:Reporte mensual"]);
    expect(ids("mitad")).toEqual(["enviada:Diseño del salón"]);
  });

  it("mi tablero sale en el orden de las columnas", () => {
    expect(ids("a").filter((x) => x.startsWith("mia:"))).toEqual(["mia:Revisar contrato", "mia:Cotizar el evento", "mia:Llamar al banco", "mia:Pagar nómina"]);
  });

  it("en modo archivo solo busca en el archivo, y sin texto lo enseña todo", () => {
    expect(ids("", "archivo")).toEqual(["archivo:Cerrar el salón de octubre"]);
    expect(ids("banco", "archivo")).toEqual([]);
  });

  it("a lo mucho 30 resultados", () => {
    const muchas = { ...donde, fichas: Array.from({ length: 50 }, (_, i) => ficha(`tarea ${i}`, "todo")) };
    expect(buscar("tarea", muchas)).toHaveLength(30);
  });

  it("los rótulos de cada grupo y el texto cuando no hay nada", () => {
    const [mia] = buscar("banco", donde);
    const [, env, arch] = buscar("salón", donde);
    expect(rotuloBusqueda(mia, true)).toBe("Mi tablero");
    expect(rotuloBusqueda(mia, false)).toBe("En tu día");
    expect(rotuloBusqueda(env, true)).toBe("Enviados");
    expect(rotuloBusqueda(arch, true)).toBe("Archivo · toca para regresarlo a Hecho");
    expect(textoSinResultados("xyz", "todo")).toBe("Nada con «xyz».");
    expect(textoSinResultados("", "archivo")).toBe("El archivo está vacío.");
    expect(textoSinResultados("", "todo")).toBe("Escribe para buscar en tu tablero, en lo que enviaste y en el archivo.");
  });

  it("el buscador de Enviados: título, estatus, persona y mi etiqueta", () => {
    const e = enviado("Reporte mensual", { statusText: "Casi listo" });
    expect(coincideEnviado(e, "", "Diego Ruiz", "Finanzas")).toBe(true);
    expect(coincideEnviado(e, "REPORTE", "Diego Ruiz", "Finanzas")).toBe(true);
    expect(coincideEnviado(e, "casi", "Diego Ruiz", "Finanzas")).toBe(true);
    expect(coincideEnviado(e, "diego", "Diego Ruiz", "Finanzas")).toBe(true);
    expect(coincideEnviado(e, "finanzas", "Diego Ruiz", "Finanzas")).toBe(true);
    expect(coincideEnviado(e, "ventas", "Diego Ruiz", "Finanzas")).toBe(false);
  });
});

describe("atajos", () => {
  it("N, F, E, Mayús + flechas y Esc; ya no hay Q", () => {
    expect(ATAJOS.map(([t]) => t)).toEqual(["N", "F", "E", "Mayús + flechas", "Esc"]);
    expect(TEXTO_TECLADO).toBe("Teclado: N nuevo · F buscar · E cambia de vista · Mayús + flechas mueve.");
  });
});

describe("hasta cuándo se queda mi estado", () => {
  it("dice el día, no «una semana»", () => {
    expect(cuandoSeQuita(1, "2026-12-31", "2026-12-31")).toBe("Se quita hoy a medianoche");
    expect(cuandoSeQuita(7, "2026-12-31", "2027-01-02")).toBe("Se quita el jueves 7 de enero");
    expect(cuandoSeQuita(7, "2026-12-31", "2027-01-06")).toBe("Se quita hoy a medianoche");
    expect(cuandoSeQuita(0, "2026-12-31", "2026-12-31")).toBe("");
  });
});

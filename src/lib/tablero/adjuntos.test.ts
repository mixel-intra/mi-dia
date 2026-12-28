// Adjuntos y ligas (docs/02, sección 38).
import { describe, expect, it } from "vitest";
import { esDireccionPermitida, esIpPublica } from "../enlaces/ip";
import { leerMeta, nombreConocido, nombreEnRuta } from "../enlaces/meta";
import { avisoDePeso, extension, ligaCorta, pesoCorto, primeraLiga, seAbre, sitioDe, textoDeArchivo, trozos } from "./adjuntos";

describe("38 · Archivos", () => {
  it("peso y tipo en corto", () => {
    expect([pesoCorto(300), pesoCorto(340 * 1024), pesoCorto(1.24 * 1024 * 1024), pesoCorto(48 * 1024 * 1024)]).toEqual(["1 KB", "340 KB", "1.2 MB", "48 MB"]);
    expect([extension("Brief final.pdf"), extension("sin tipo"), extension("a.tar.gz")]).toEqual(["PDF", "", "GZ"]);
  });
  it("si pesa de más, dice cuánto y por dónde mandarlo", () => {
    expect(avisoDePeso("video.mov", 48 * 1024 * 1024)).toBe("«video.mov» pesa 48 MB y el tope es 10 MB. Súbelo a WeTransfer o Drive y pega la liga.");
    expect(avisoDePeso("a.zip", 10 * 1024 * 1024 + 1)).toContain("pesa 11 MB");
  });
  it("una foto sin texto dice «Foto»; lo demás, su nombre", () => {
    expect(textoDeArchivo({ mime: "image/webp", nombre: "IMG_1.jpg" })).toBe("Foto");
    expect(textoDeArchivo({ mime: "application/pdf", nombre: "Brief.pdf" })).toBe("Brief.pdf");
  });
  it("solo fotos y PDF se abren; lo demás se descarga", () => {
    expect(["image/png", "application/pdf", "image/svg+xml", "text/html"].map((mime) => seAbre({ mime }))).toEqual([true, true, false, false]);
  });
});

describe("38 · Ligas en el texto", () => {
  it("las encuentra con y sin https, sin llevarse la puntuación", () => {
    expect(primeraLiga("Mira https://ejemplo.com/nota?a=1, está buena")).toBe("https://ejemplo.com/nota?a=1");
    expect(primeraLiga("va: we.tl/t-AbC123.")).toBe("https://we.tl/t-AbC123");
    expect(primeraLiga("(www.intralabs.ai)")).toBe("https://www.intralabs.ai");
    expect(primeraLiga("https://es.wikipedia.org/wiki/Uno_(banda)")).toBe("https://es.wikipedia.org/wiki/Uno_(banda)");
  });
  it("no confunde texto normal ni correos", () => {
    for (const t of ["listo.va", "a las 10.30", "ana@intralabs.ai", "y/o", "javascript:alert(1)", "https://"]) expect(primeraLiga(t)).toBeNull();
  });
  it("el texto se arma igual que como se escribió", () => {
    const t = "uno https://a.mx/x y www.b.mx, fin";
    expect(trozos(t).map((x) => x.texto).join("")).toBe(t);
    expect(trozos(t).filter((x) => x.url)).toHaveLength(2);
  });
  it("se enseña corta", () => {
    expect(ligaCorta("https://www.ejemplo.com/")).toBe("ejemplo.com");
    expect(ligaCorta(`https://ejemplo.com/${"a".repeat(80)}`)).toHaveLength(42);
    expect(sitioDe("https://www.canva.com/design/1")).toBe("canva.com");
  });
});

describe("38 · Qué dice la página", () => {
  it("lee Open Graph con entidades, comillas y orden distintos", () => {
    const html = `<head><title>Otro</title><meta content='Caf&eacute; &amp; pan &#8211; Men&#xFA;' property="og:title"><meta name="description" content="Lo de hoy"><meta property=og:image content="/foto.jpg"></head>`;
    expect(leerMeta(html, "https://ejemplo.com/a/b")).toEqual({ titulo: "Café & pan – Menú", descripcion: "Lo de hoy", imagen: "https://ejemplo.com/foto.jpg" });
  });
  it("sin Open Graph usa el título; una imagen rara no pasa", () => {
    expect(leerMeta(`<title> Hola\n mundo </title><meta property="og:image" content="javascript:x">`, "https://a.mx")).toEqual({ titulo: "Hola mundo", descripcion: "", imagen: null });
  });
  it("lo de Google con candado dice qué es", () => {
    expect(nombreConocido("https://docs.google.com/spreadsheets/d/1/edit")).toBe("Hoja de cálculo de Google");
    expect(nombreConocido("https://drive.google.com/drive/folders/1")).toBe("Carpeta de Drive");
    expect(nombreConocido("https://ejemplo.com")).toBeNull();
    expect(nombreEnRuta("https://a.mx/docs/Brief%20final.pdf")).toBe("Brief final.pdf");
  });
});

describe("38 · A dónde no va el servidor", () => {
  it("nada de redes internas", () => {
    for (const ip of ["127.0.0.1", "10.0.0.5", "172.20.1.1", "192.168.1.1", "169.254.169.254", "0.0.0.0", "100.64.0.1", "::1", "::ffff:127.0.0.1", "fd00::1", "fe80::1", "64:ff9b::a00:1", "2002:7f00:1::"]) expect(esIpPublica(ip), ip).toBe(false);
    for (const ip of ["8.8.8.8", "104.16.1.1", "2606:4700::1111"]) expect(esIpPublica(ip), ip).toBe(true);
  });
  it("ni puertos, usuarios, otros protocolos o nombres internos", () => {
    const si = (u: string) => esDireccionPermitida(new URL(u));
    for (const u of ["http://localhost/", "http://127.1/", "http://2130706433/", "http://[::1]/", "https://a.com:8080/", "https://yo:x@a.com/", "ftp://a.com/", "file:///etc/passwd", "http://db.internal/", "http://impresora.local/"]) expect(si(u), u).toBe(false);
    expect(si("https://ejemplo.com/a")).toBe(true);
  });
});

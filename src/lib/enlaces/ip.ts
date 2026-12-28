// Direcciones a las que el servidor nunca va al leer una liga: la propia máquina, redes internas y
// los datos de la nube (169.254.169.254). Sin esto, pegar una liga serviría para espiar por dentro.
import { BlockList, isIP } from "node:net";

const NO = new BlockList();
for (const [red, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) NO.addSubnet(red, bits, "ipv4");
// De IPv6 solo se va a lo público (2000::/3), sin túneles que llevan dentro una IPv4.
const SI6 = new BlockList();
SI6.addSubnet("2000::", 3, "ipv6");
const NO6 = new BlockList();
for (const [red, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16]] as const) NO6.addSubnet(red, bits, "ipv6");

export function esIpPublica(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) return !NO.check(ip, "ipv4");
  if (v === 6) return SI6.check(ip, "ipv6") && !NO6.check(ip, "ipv6");
  return false;
}

/** ¿Se puede pedir esta dirección? El nombre se revisa otra vez al resolverlo (leer-liga.ts). */
export function esDireccionPermitida(u: URL): boolean {
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  if (u.username || u.password || (u.port && u.port !== "80" && u.port !== "443")) return false;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) return esIpPublica(host);
  return host.includes(".") && !/\.(local|internal|localhost|lan|home|arpa)\.?$/i.test(host);
}

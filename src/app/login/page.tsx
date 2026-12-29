import { rutaSiguiente } from "@/lib/auth/siguiente";
import { BotonGoogle } from "./boton-google";
import { SinNotificaciones } from "./sin-notificaciones";

export const metadata = { title: "Entrar · Mi día" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; siguiente?: string }> }) {
  const { error, siguiente } = await searchParams;

  return (
    <main className="provisional">
      <h1>Mi día</h1>
      <p>Entra con tu cuenta de Google de intralabs.ai.</p>
      <BotonGoogle siguiente={rutaSiguiente(siguiente)} />
      {error ? <p className="aviso">No se pudo entrar. Inténtalo de nuevo.</p> : null}
      <SinNotificaciones />
    </main>
  );
}

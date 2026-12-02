import { BotonGoogle } from "./boton-google";

export const metadata = { title: "Entrar · Mi día" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  return (
    <main className="provisional">
      <h1>Mi día</h1>
      <p>Entra con tu cuenta de Google de intralabs.ai.</p>
      <BotonGoogle />
      {error ? <p className="aviso">No se pudo entrar. Inténtalo de nuevo.</p> : null}
    </main>
  );
}

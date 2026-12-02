export const metadata = { title: "Sin acceso · Mi día" };

export default function NoAutorizado() {
  return (
    <main className="provisional">
      <h1>Mi día</h1>
      <p>Esa cuenta no es de intralabs.ai. Entra con tu correo de intra.</p>
      <a className="boton" href="/auth/salir">
        Entrar con otra cuenta
      </a>
    </main>
  );
}

import Link from "next/link";

export const metadata = { title: "Mais" };

export default function Page() {
  return (
    <main>
      <h1>Mais</h1>
      <nav aria-label="Mais opções" style={{ display: "grid", gap: 12 }}>
        <Link href="/mais/perfil" className="botao botao-sec">Perfil</Link>
        <Link href="/mais/familia" className="botao botao-sec">Família</Link>
        <Link href="/mais/conta" className="botao botao-sec">Minha conta</Link>
        <Link href="/termos" className="botao botao-sec">Termos</Link>
        <Link href="/privacidade" className="botao botao-sec">Privacidade</Link>
      </nav>
      <form action="/sair" method="post" style={{ marginTop: 24 }}>
        <button className="botao" style={{ width: "100%" }}>Sair</button>
      </form>
    </main>
  );
}

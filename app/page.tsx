import Link from "next/link";

export default async function Inicio({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const { conta } = await searchParams;
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: "48px 20px" }}>
      {conta === "excluida" && <p role="status">Conta excluída.</p>}
      <h1>Vida em Família</h1>
      <p>Cuide da alimentação, do movimento, do sono e da sua evolução, sem anúncios e sem rastreadores.</p>
      <div style={{ display: "grid", gap: 12, marginTop: 24 }}>
        <Link href="/entrar" className="botao">Entrar</Link>
        <Link href="/criar-conta" className="botao botao-sec">Criar conta</Link>
      </div>
    </main>
  );
}

import Link from "next/link";
import { Publico } from "@/components/Publico";

export default async function Inicio({ searchParams }: { searchParams: Promise<{ conta?: string }> }) {
  const { conta } = await searchParams;
  return (
    <Publico>
      {conta === "excluida" && <p role="status">Conta excluída.</p>}
      <h1>Vida em Família</h1>
      <p className="lema">Cuide da alimentação, do movimento, do sono e da sua evolução, sem anúncios e sem rastreadores.</p>
      <div className="acoes-grade">
        <Link href="/entrar" className="botao">Entrar</Link>
        <Link href="/criar-conta" className="botao botao-sec">Criar conta</Link>
      </div>
    </Publico>
  );
}

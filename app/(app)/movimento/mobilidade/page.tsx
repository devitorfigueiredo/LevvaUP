import Link from "next/link";
import { EstadoVazio } from "@/components/EstadoVazio";
import { contexto } from "@/lib/contexto";
import { AVISO_MOBILIDADE } from "@/lib/treino";
import { carregarExercicios } from "@/lib/treinoDados";

export const metadata = { title: "Mobilidade e postura" };

const SECOES: [string, string][] = [
  ["mobilidade-matinal", "Mobilidade matinal"], ["pausas-trabalho", "Pausas durante o trabalho"], ["baixo-impacto", "Movimentos de baixo impacto"],
  ["equilibrio", "Equilíbrio"], ["mobilidade-quadril", "Mobilidade de quadril"], ["mobilidade-ombros", "Mobilidade de ombros"],
  ["estabilidade", "Estabilidade corporal"], ["posicoes-dormir", "Posições confortáveis para dormir"], ["ergonomia", "Ergonomia no trabalho"],
  ["recuperacao", "Recuperação após atividades"], ["mobilidade", "Mobilidade (geral)"], ["alongamentos", "Alongamentos"],
];

export default async function Page() {
  const ctx = await contexto();
  const itens = await carregarExercicios(ctx.supabase, SECOES.map(([s]) => s));
  const dor = ctx.resultado.regioesComDor;
  return (
    <main>
      <p><Link href="/movimento">‹ Movimento</Link></p>
      <h1>Mobilidade, posições e postura</h1>
      <p className="alerta" role="note">{AVISO_MOBILIDADE}</p>
      {dor.length > 0 && <p className="dica">Você relatou dor persistente ({dor.join(", ")}): faça só o que não provoca dor e leve esta lista ao seu profissional.</p>}
      {!itens.length && <EstadoVazio icone="movimento" titulo="Conteúdo em preparação" texto="As orientações ilustradas aparecem aqui depois de escritas e revisadas por profissional." />}
      {SECOES.map(([slug, titulo]) => {
        const doTema = itens.filter((i) => i.categoria === slug);
        if (!doTema.length) return null;
        return (
          <section key={slug} className="card">
            <h2 className="card-titulo">{titulo}</h2>
            <ul className="atalhos">{doTema.map((i) => (
              <li key={i.id}><Link href={`/biblioteca/exercicios/${i.id}`}>{i.nome}{!i.publicado && " (prévia · não revisado)"}</Link></li>
            ))}</ul>
          </section>
        );
      })}
    </main>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { AVISO_SEGURANCA, linhaRevisao } from "@/lib/biblioteca";
import { clienteServidor } from "@/lib/supabase/servidor";
import { Foto, urlMidia, type Midia } from "../../comuns";

export const metadata = { title: "Exercício" };

type Ex = {
  nome: string; descricao: string | null; nivel: string | null; posicao_inicial: string | null; posicao_final: string | null;
  sequencia: string[] | null; orientacoes: string[] | null; erros_comuns: string[] | null; precaucoes: string[] | null;
  revisado_em: string | null;
  inicio: Midia; fim: Midia; animacao: Midia; video: Midia;
  exercicio_grupos: { principal: boolean; grupos_musculares: { nome: string } | null }[];
  exercicio_equipamentos: { equipamentos: { nome: string } | null }[];
  exercicio_alternativas: { alternativa: { id: string; nome: string } | null }[];
};

function Lista({ titulo, itens, ordenada }: { titulo: string; itens: string[] | null; ordenada?: boolean }) {
  if (!itens?.length) return null;
  const Tag = ordenada ? "ol" : "ul";
  return <><h2>{titulo}</h2><Tag className="passos">{itens.map((t, k) => <li key={k}>{t}</li>)}</Tag></>;
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await clienteServidor();
  const m = "caminho, descricao_alt, tipo";
  const { data } = await supabase.from("exercicios").select(
    `*, inicio:midias!midia_inicio_id(${m}), fim:midias!midia_fim_id(${m}), animacao:midias!midia_animacao_id(${m}),
     video:midias!midia_video_id(${m}), exercicio_grupos(principal, grupos_musculares(nome)),
     exercicio_equipamentos(equipamentos(nome)), exercicio_alternativas!exercicio_id(alternativa:exercicios!alternativa_id(id, nome))`,
  ).eq("id", id).eq("status", "publicado").maybeSingle();
  if (!data) notFound();
  const e = data as unknown as Ex;
  const principal = e.exercicio_grupos.filter((g) => g.principal).map((g) => g.grupos_musculares?.nome).filter(Boolean);
  const secundarios = e.exercicio_grupos.filter((g) => !g.principal).map((g) => g.grupos_musculares?.nome).filter(Boolean);
  const equips = e.exercicio_equipamentos.map((q) => q.equipamentos?.nome).filter(Boolean);
  const alternativas = e.exercicio_alternativas.map((a) => a.alternativa).filter((a): a is { id: string; nome: string } => !!a);
  return (
    <main>
      <p><Link href="/biblioteca/exercicios">← Exercícios</Link></p>
      <h1>{e.nome}</h1>
      <p className="aviso-seguranca" role="note">{AVISO_SEGURANCA}</p>
      <div className="grade-fotos">
        <figure><Foto url={urlMidia(supabase, e.inicio)} alt={e.inicio?.descricao_alt ?? "Posição inicial"} icone="movimento" /><figcaption>Posição inicial</figcaption></figure>
        <figure><Foto url={urlMidia(supabase, e.fim)} alt={e.fim?.descricao_alt ?? "Posição final"} icone="movimento" /><figcaption>Posição final</figcaption></figure>
      </div>
      {e.animacao && <Foto url={urlMidia(supabase, e.animacao)} alt={e.animacao.descricao_alt} icone="movimento" />}
      {e.video && <video controls preload="none" src={urlMidia(supabase, e.video) ?? undefined} aria-label={e.video.descricao_alt} />}
      {e.descricao && <p>{e.descricao}</p>}
      <section className="card">
        <p><strong>Grupo principal:</strong> {principal.join(", ") || "indisponível"}</p>
        {secundarios.length > 0 && <p><strong>Grupos secundários:</strong> {secundarios.join(", ")}</p>}
        <p><strong>Equipamentos:</strong> {equips.join(", ") || "nenhum"}</p>
        {e.nivel && <p><strong>Nível:</strong> {e.nivel === "intermediario" ? "intermediário" : e.nivel === "avancado" ? "avançado" : e.nivel}</p>}
      </section>
      {e.posicao_inicial && <><h2>Posição inicial</h2><p>{e.posicao_inicial}</p></>}
      <Lista titulo="Sequência do movimento" itens={e.sequencia} ordenada />
      {e.posicao_final && <><h2>Posição final</h2><p>{e.posicao_final}</p></>}
      <Lista titulo="Orientações" itens={e.orientacoes} />
      <Lista titulo="Erros comuns" itens={e.erros_comuns} />
      <Lista titulo="Precauções" itens={e.precaucoes} />
      {alternativas.length > 0 && (
        <><h2>Alternativas</h2><ul>{alternativas.map((a) => <li key={a.id}><Link href={`/biblioteca/exercicios/${a.id}`}>{a.nome}</Link></li>)}</ul></>
      )}
      <p className="fonte-linha">Revisão profissional concluída · {linhaRevisao(e.revisado_em)}</p>
    </main>
  );
}

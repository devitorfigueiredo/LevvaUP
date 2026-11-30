import Link from "next/link";
import { notFound } from "next/navigation";
import { AVISO_TRACOS, type ItemVisao } from "@/lib/biblioteca";
import { NUTRIENTES_PREVIA } from "@/lib/editores";
import { paraExibir } from "@/lib/unidades";
import { clienteServidor } from "@/lib/supabase/servidor";
import { Foto, urlMidia, type Midia } from "../../comuns";
import { Porcoes } from "./Porcoes";

export const metadata = { title: "Receita" };

type Alimento = Record<string, unknown> & { nome: string };
type Item = { gramas: number; medida_caseira: string | null; ordem: number; alimentos: Alimento | null };
type Receita = {
  titulo: string; descricao: string | null; porcoes: number; tempo_preparo_min: number | null; modo_preparo: string[] | null;
  conservacao: string | null; congela: string | null; custo_porcao: number | null; substituicoes: string | null;
  alergenicos: string[] | null; midias: Midia; receita_itens: Item[] | null;
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await clienteServidor();
  const { data } = await supabase.from("receitas")
    .select("*, midias(caminho, descricao_alt, tipo), receita_itens(gramas, medida_caseira, ordem, alimentos(*))")
    .eq("id", id).eq("status", "publicado").maybeSingle();
  if (!data) notFound();
  const r = data as unknown as Receita;
  const chaves = NUTRIENTES_PREVIA.map(([k]) => k as string);
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  // Alimento não publicado volta null pela RLS: vira "ingrediente em revisão" e deixa o total parcial.
  const itens: ItemVisao[] = [...(r.receita_itens ?? [])].sort((x, y) => x.ordem - y.ordem).map((i) => ({
    nome: i.alimentos?.nome ?? null, gramas: Number(i.gramas), medida_caseira: i.medida_caseira,
    valores100: i.alimentos ? Object.fromEntries(chaves.map((k) => [k, num(i.alimentos![k])])) : null,
  }));
  const alerg = r.alergenicos;
  return (
    <main>
      <p><Link href="/biblioteca/receitas">← Receitas</Link></p>
      <h1>{r.titulo}</h1>
      <Foto url={urlMidia(supabase, r.midias)} alt={r.midias?.descricao_alt ?? r.titulo} icone="biblioteca" />
      {r.descricao && <p>{r.descricao}</p>}
      <p className="card-apoio">
        Rendimento: {r.porcoes} porções{r.tempo_preparo_min ? ` · Preparo: ${r.tempo_preparo_min} min` : ""}
        {r.custo_porcao !== null && ` · Custo estimado: R$ ${paraExibir(Number(r.custo_porcao), 2)} por porção`}
      </p>
      <Porcoes itens={itens} porcoes={r.porcoes} />
      {(r.modo_preparo ?? []).length > 0 && (
        <><h2>Modo de preparo</h2><ol className="passos">{r.modo_preparo!.map((p, k) => <li key={k}>{p}</li>)}</ol></>
      )}
      <section className="card">
        <p><strong>Alergênicos:</strong>{" "}
          {alerg === null ? "indisponível" : alerg.length ? alerg.join(", ") : "nenhum conhecido"} ({AVISO_TRACOS})</p>
        <p><strong>Conservação:</strong> {r.conservacao ?? "indisponível"}
          {r.congela ? ` · Congela: ${r.congela === "sim" ? "sim" : "não"}` : ""}</p>
        {r.substituicoes && <p><strong>Substituições:</strong> {r.substituicoes}</p>}
      </section>
      <button className="botao-sec" disabled aria-describedby="aviso-compras">Adicionar à lista de compras</button>
      <p id="aviso-compras" className="card-apoio">Chega na E3 (M10).</p>
    </main>
  );
}

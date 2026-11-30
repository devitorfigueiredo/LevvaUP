import Link from "next/link";
import { notFound } from "next/navigation";
import { AVISO_TRACOS, linhaFonte, linhaRevisao, linhasAlimento, type AlimentoFicha } from "@/lib/biblioteca";
import { clienteServidor } from "@/lib/supabase/servidor";
import { Foto, urlMidia, type Midia } from "../../comuns";

export const metadata = { title: "Alimento" };

type Ficha = AlimentoFicha & {
  nome: string; descricao: string | null; estado: string | null; preparo: string | null; conservacao: string | null;
  unidade_comercial: string | null; alergenicos: string[] | null; fonte_ref: string | null; revisado_em: string | null;
  categorias: { nome: string } | null; fontes: { sigla: string } | null; midias: Midia;
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await clienteServidor();
  const { data } = await supabase.from("alimentos")
    .select("*, categorias(nome), fontes(sigla), midias(caminho, descricao_alt, tipo)")
    .eq("id", id).eq("status", "publicado").maybeSingle();
  if (!data) notFound();
  const a = data as unknown as Ficha;
  const texto = (v: string | null) => v ?? "indisponível";
  return (
    <main>
      <p><Link href="/biblioteca/alimentos">← Alimentos</Link></p>
      <h1>{a.nome}</h1>
      <Foto url={urlMidia(supabase, a.midias)} alt={a.midias?.descricao_alt ?? a.nome} icone="alimentacao" />
      <section className="card">
        <p className="card-apoio">{a.categorias?.nome}{a.estado ? ` · ${a.estado}` : ""}{a.preparo ? ` · ${a.preparo}` : ""}</p>
        <p>{texto(a.descricao)}</p>
      </section>
      <table className="tabela-nutri">
        <caption>Valores por 100 g e por porção de referência ({a.porcao_ref_g} g)</caption>
        <thead><tr><th scope="col">Nutriente</th><th scope="col">100 g</th><th scope="col">Porção</th></tr></thead>
        <tbody>
          {linhasAlimento(a).map((l) => (
            <tr key={l.chave}><th scope="row">{l.rotulo}</th><td>{l.por100}</td><td>{l.porPorcao}</td></tr>
          ))}
        </tbody>
      </table>
      <section className="card">
        <p><strong>Alergênicos:</strong>{" "}
          {a.alergenicos === null ? "indisponível" : a.alergenicos.length ? a.alergenicos.join(", ") : "nenhum conhecido"} ({AVISO_TRACOS})</p>
        <p><strong>Conservação:</strong> {texto(a.conservacao)}</p>
        <p><strong>Unidade comercial:</strong> {texto(a.unidade_comercial)}</p>
      </section>
      <p className="fonte-linha">{linhaFonte(a.fontes?.sigla ?? null, a.fonte_ref)} · {linhaRevisao(a.revisado_em)}</p>
    </main>
  );
}

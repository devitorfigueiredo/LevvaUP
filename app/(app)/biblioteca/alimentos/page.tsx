import Link from "next/link";
import { faixaDaPagina, padraoBusca } from "@/lib/biblioteca";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BuscaFiltros, ListaVazia, Paginacao } from "../comuns";

export const metadata = { title: "Alimentos" };

type SP = { q?: string; categoria?: string; pagina?: string };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const supabase = await clienteServidor();
  const { pagina, de, ate } = faixaDaPagina(sp.pagina);
  const padrao = padraoBusca(sp.q);
  const { data: cats } = await supabase.from("categorias").select("id, slug, nome").eq("tipo", "alimento").order("ordem");
  const categoria = (cats ?? []).find((c) => c.slug === sp.categoria);

  let q = supabase.from("alimentos")
    .select("id, nome, estado, categorias(nome)", { count: "exact" })
    .eq("status", "publicado").order("nome").range(de, ate);
  if (padrao) q = q.ilike("nome", padrao);
  if (categoria) q = q.eq("categoria_id", categoria.id);
  const { data, count, error } = await q;
  const itens = (data ?? []) as unknown as { id: string; nome: string; estado: string | null; categorias: { nome: string } | null }[];
  const params: Record<string, string> = {};
  if (sp.q?.trim()) params.q = sp.q.trim();
  if (categoria) params.categoria = categoria.slug;

  return (
    <main>
      <h1>Alimentos</h1>
      <BuscaFiltros q={sp.q ?? ""} rotuloBusca="Buscar alimento" filtros={[
        { nome: "categoria", rotulo: "Categoria", atual: categoria?.slug ?? "", opcoes: (cats ?? []).map((c) => ({ valor: c.slug, rotulo: c.nome })) },
      ]} />
      {error && <p className="erro" role="alert">Não foi possível carregar os alimentos agora. Tente de novo.</p>}
      {!error && itens.length === 0 && <ListaVazia icone="alimentacao" filtrando={Object.keys(params).length > 0} />}
      <ul className="biblioteca-lista">
        {itens.map((a) => (
          <li key={a.id}>
            <Link href={`/biblioteca/alimentos/${a.id}`}>{a.nome}<small>{a.categorias?.nome}</small></Link>
          </li>
        ))}
      </ul>
      {(count ?? 0) > 0 && <Paginacao base="/biblioteca/alimentos" params={params} pagina={pagina} total={count ?? 0} />}
    </main>
  );
}

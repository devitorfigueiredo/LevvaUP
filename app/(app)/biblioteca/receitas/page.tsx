import Link from "next/link";
import { faixaDaPagina, padraoBusca } from "@/lib/biblioteca";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BuscaFiltros, ListaVazia, Paginacao } from "../comuns";

export const metadata = { title: "Receitas" };

type SP = { q?: string; categoria?: string; pagina?: string };

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const supabase = await clienteServidor();
  const { pagina, de, ate } = faixaDaPagina(sp.pagina);
  const padrao = padraoBusca(sp.q);
  const { data: cats } = await supabase.from("categorias").select("id, slug, nome").eq("tipo", "receita").order("ordem");
  const categoria = (cats ?? []).find((c) => c.slug === sp.categoria);
  let q = supabase.from("receitas").select("id, titulo, porcoes, tempo_preparo_min", { count: "exact" })
    .eq("status", "publicado").order("titulo").range(de, ate);
  if (padrao) q = q.ilike("titulo", padrao);
  if (categoria) q = q.eq("categoria_id", categoria.id);
  const { data, count, error } = await q;
  const params: Record<string, string> = {};
  if (sp.q?.trim()) params.q = sp.q.trim();
  if (categoria) params.categoria = categoria.slug;
  return (
    <main>
      <h1>Receitas</h1>
      <BuscaFiltros q={sp.q ?? ""} rotuloBusca="Buscar receita" filtros={[
        { nome: "categoria", rotulo: "Categoria", atual: categoria?.slug ?? "", opcoes: (cats ?? []).map((c) => ({ valor: c.slug, rotulo: c.nome })) },
      ]} />
      {error && <p className="erro" role="alert">Não foi possível carregar as receitas agora. Tente de novo.</p>}
      {!error && (data ?? []).length === 0 && <ListaVazia icone="biblioteca" filtrando={Object.keys(params).length > 0} />}
      <ul className="biblioteca-lista">
        {(data ?? []).map((r) => (
          <li key={r.id}>
            <Link href={`/biblioteca/receitas/${r.id}`}>{r.titulo}
              <small>{r.porcoes} porções{r.tempo_preparo_min ? ` · ${r.tempo_preparo_min} min` : ""}</small></Link>
          </li>
        ))}
      </ul>
      {(count ?? 0) > 0 && <Paginacao base="/biblioteca/receitas" params={params} pagina={pagina} total={count ?? 0} />}
    </main>
  );
}

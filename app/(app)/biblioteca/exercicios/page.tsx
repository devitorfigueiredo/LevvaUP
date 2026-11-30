import Link from "next/link";
import { AVISO_SEGURANCA, faixaDaPagina, padraoBusca } from "@/lib/biblioteca";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BuscaFiltros, ListaVazia, Paginacao } from "../comuns";

export const metadata = { title: "Exercícios" };

type SP = { q?: string; categoria?: string; nivel?: string; grupo?: string; equipamento?: string; pagina?: string };
const NIVEIS = [{ valor: "iniciante", rotulo: "Iniciante" }, { valor: "intermediario", rotulo: "Intermediário" }, { valor: "avancado", rotulo: "Avançado" }];

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const supabase = await clienteServidor();
  const { pagina, de, ate } = faixaDaPagina(sp.pagina);
  const padrao = padraoBusca(sp.q);
  const [{ data: cats }, { data: grupos }, { data: equips }] = await Promise.all([
    supabase.from("categorias").select("id, slug, nome").eq("tipo", "exercicio").order("ordem"),
    supabase.from("grupos_musculares").select("id, nome").order("ordem"),
    supabase.from("equipamentos").select("id, nome").order("ordem"),
  ]);
  const categoria = (cats ?? []).find((c) => c.slug === sp.categoria);
  const nivel = NIVEIS.find((n) => n.valor === sp.nivel);
  const grupo = (grupos ?? []).find((g) => g.id === sp.grupo);
  const equip = (equips ?? []).find((e) => e.id === sp.equipamento);

  // Filtros por ligação: pega os ids dos exercícios ligados e restringe a lista a eles.
  let ids: string[] | null = null;
  const restringir = (novos: string[]) => { ids = ids === null ? novos : ids.filter((i) => novos.includes(i)); };
  if (grupo) {
    const { data } = await supabase.from("exercicio_grupos").select("exercicio_id").eq("grupo_id", grupo.id);
    restringir((data ?? []).map((d) => d.exercicio_id));
  }
  if (equip) {
    const { data } = await supabase.from("exercicio_equipamentos").select("exercicio_id").eq("equipamento_id", equip.id);
    restringir((data ?? []).map((d) => d.exercicio_id));
  }
  let q = supabase.from("exercicios").select("id, nome, nivel", { count: "exact" })
    .eq("status", "publicado").order("nome").range(de, ate);
  if (padrao) q = q.ilike("nome", padrao);
  if (categoria) q = q.eq("categoria_id", categoria.id);
  if (nivel) q = q.eq("nivel", nivel.valor);
  if (ids !== null) q = q.in("id", (ids as string[]).length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const { data, count, error } = await q;

  const params: Record<string, string> = {};
  if (sp.q?.trim()) params.q = sp.q.trim();
  if (categoria) params.categoria = categoria.slug;
  if (nivel) params.nivel = nivel.valor;
  if (grupo) params.grupo = grupo.id;
  if (equip) params.equipamento = equip.id;
  return (
    <main>
      <h1>Exercícios</h1>
      <p className="aviso-seguranca" role="note">{AVISO_SEGURANCA}</p>
      <BuscaFiltros q={sp.q ?? ""} rotuloBusca="Buscar exercício" filtros={[
        { nome: "categoria", rotulo: "Categoria", atual: categoria?.slug ?? "", opcoes: (cats ?? []).map((c) => ({ valor: c.slug, rotulo: c.nome })) },
        { nome: "grupo", rotulo: "Grupo muscular", atual: grupo?.id ?? "", opcoes: (grupos ?? []).map((g) => ({ valor: g.id, rotulo: g.nome })) },
        { nome: "equipamento", rotulo: "Equipamento", atual: equip?.id ?? "", opcoes: (equips ?? []).map((e) => ({ valor: e.id, rotulo: e.nome })) },
        { nome: "nivel", rotulo: "Nível", atual: nivel?.valor ?? "", opcoes: NIVEIS },
      ]} />
      {error && <p className="erro" role="alert">Não foi possível carregar os exercícios agora. Tente de novo.</p>}
      {!error && (data ?? []).length === 0 && <ListaVazia icone="movimento" filtrando={Object.keys(params).length > 0} />}
      <ul className="biblioteca-lista">
        {(data ?? []).map((e) => (
          <li key={e.id}><Link href={`/biblioteca/exercicios/${e.id}`}>{e.nome}
            <small>{NIVEIS.find((n) => n.valor === e.nivel)?.rotulo ?? ""}</small></Link></li>
        ))}
      </ul>
      {(count ?? 0) > 0 && <Paginacao base="/biblioteca/exercicios" params={params} pagina={pagina} total={count ?? 0} />}
    </main>
  );
}

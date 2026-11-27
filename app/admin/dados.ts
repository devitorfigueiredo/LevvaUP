import { clienteServidor } from "@/lib/supabase/servidor";
import type { CampoPainel, ConfigPainel, MapasExportacao, MapasImportacao } from "@/lib/painel";

export type Opcao = { id: string; rotulo: string };
type Cliente = Awaited<ReturnType<typeof clienteServidor>>;

// Opções de um campo FK (até 2.000 itens, ordenados pelo rótulo).
export async function opcoesFk(supabase: Cliente, campo: CampoPainel): Promise<Opcao[]> {
  const f = campo.fk!;
  let q = supabase.from(f.tabela).select(`id, ${f.rotulo}`).order(f.rotulo).limit(2000);
  if (f.tabela === "categorias" && f.tipoCategoria) q = q.eq("tipo", f.tipoCategoria);
  const { data, error } = await q;
  if (error || !data) return [];
  return (data as unknown as Record<string, string>[]).map((r) => ({ id: r.id, rotulo: r[f.rotulo] }));
}

// id → rótulo de cada coluna FK de uma lista de linhas.
export async function rotulosFk(supabase: Cliente, cfg: ConfigPainel, linhas: Record<string, unknown>[]) {
  const out: Record<string, Map<string, string>> = {};
  for (const c of cfg.campos.filter((c) => c.tipo === "fk" && cfg.colunas.includes(c.col))) {
    const ids = [...new Set(linhas.map((l) => l[c.col] as string | null).filter((x): x is string => !!x))];
    out[c.col] = new Map();
    if (!ids.length) continue;
    const { data } = await supabase.from(c.fk!.tabela).select(`id, ${c.fk!.rotulo}`).in("id", ids);
    for (const r of (data ?? []) as unknown as Record<string, string>[]) out[c.col].set(r.id, r[c.fk!.rotulo]);
  }
  return out;
}

// slug→id (do tipo da entidade) e sigla→id, para importar; ou o inverso, para exportar.
export async function mapasRef(
  supabase: Cliente, tipoCategoria?: string,
): Promise<{ imp: MapasImportacao; exp: MapasExportacao } | { erro: string }> {
  const [c, f] = await Promise.all([
    supabase.from("categorias").select("id, slug, tipo").limit(5000),
    supabase.from("fontes").select("id, sigla").limit(5000),
  ]);
  if (c.error || f.error) return { erro: "Não foi possível ler categorias e fontes." };
  const imp: MapasImportacao = { categorias: new Map(), fontes: new Map() };
  const exp: MapasExportacao = { categorias: new Map(), fontes: new Map() };
  for (const r of c.data) {
    exp.categorias.set(r.id, r.slug);
    if (r.tipo === tipoCategoria) imp.categorias.set(r.slug, r.id);
  }
  for (const r of f.data) { imp.fontes.set(r.sigla, r.id); exp.fontes.set(r.id, r.sigla); }
  return { imp, exp };
}

import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Respostas } from "@/lib/avaliacao";
import type { Candidata, Preferencias } from "@/lib/cardapio";

const NUTRI = ["energia_kcal", "proteina_g", "lipidio_g", "carboidrato_g", "fibra_g", "sodio_mg"] as const;

type Linha = {
  id: string; titulo: string; porcoes: number; categorias: { slug: string } | null;
  receita_itens: { gramas: number; alimentos: ({ id: string; nome: string; alergenicos: string[] | null; tracos: string[]; categorias: { slug: string } | null } & Record<string, unknown>) | null }[];
};

// Receitas publicadas com ingredientes (a RLS só devolve o que está publicado).
export async function carregarCandidatas(supabase: SupabaseClient): Promise<Candidata[]> {
  const { data, error } = await supabase.from("receitas")
    .select(`id, titulo, porcoes, categorias(slug), receita_itens(gramas, alimentos(id, nome, alergenicos, tracos, categorias(slug), ${NUTRI.join(", ")}))`)
    .eq("status", "publicado").limit(500);
  if (error) throw error;
  return ((data ?? []) as unknown as Linha[]).map((r) => ({
    id: r.id, titulo: r.titulo, porcoes: r.porcoes, categoria: r.categorias?.slug ?? null,
    // ingrediente cujo alimento não está publicado/visível: a receita fica sem ele e é recusada como incompleta
    itens: r.receita_itens.some((i) => !i.alimentos) ? [] : r.receita_itens.map((i) => ({
      alimentoId: i.alimentos!.id, nome: i.alimentos!.nome, categoria: i.alimentos!.categorias?.slug ?? null,
      alergenicos: i.alimentos!.alergenicos, tracos: i.alimentos!.tracos ?? [], gramas: Number(i.gramas),
      valores100: Object.fromEntries(NUTRI.map((k) => [k, i.alimentos![k] == null ? null : Number(i.alimentos![k])])),
    })),
  }));
}

export function preferenciasDe(lista: Respostas[]): Preferencias {
  const junta = (k: string) => [...new Set(lista.flatMap((r) => (Array.isArray(r[k]) ? (r[k] as string[]) : [])))];
  return {
    restricoes: junta("restricoes"),
    alergias: junta("alergias"),
    naoGosta: [...new Set(lista.flatMap((r) => String(r.nao_gosta ?? "").split(/[,;\n]/).map((s) => s.trim()).filter(Boolean)))],
  };
}

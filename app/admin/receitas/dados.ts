import { clienteServidor } from "@/lib/supabase/servidor";
import { NUTRIENTES_PREVIA, type ItemReceita } from "@/lib/editores";

export type ItemCarregado = ItemReceita & { id: string; alimento_id: string; medida_caseira: string | null; ordem: number };

const COLS = NUTRIENTES_PREVIA.map(([k]) => k).join(", ");

export async function carregarItens(supabase: Awaited<ReturnType<typeof clienteServidor>>, receitaId: string) {
  const { data, error } = await supabase.from("receita_itens")
    .select(`id, alimento_id, gramas, medida_caseira, ordem, alimentos(nome, status, alergenicos, ${COLS})`)
    .eq("receita_id", receitaId).order("ordem").order("criado_em");
  if (error) return { erro: error.message, itens: [] as ItemCarregado[] };
  const itens = (data as unknown as Record<string, unknown>[]).map((r): ItemCarregado => {
    const a = (r.alimentos ?? {}) as Record<string, unknown>;
    return {
      id: r.id as string, alimento_id: r.alimento_id as string, gramas: Number(r.gramas), medida_caseira: r.medida_caseira as string | null,
      ordem: r.ordem as number, nome: (a.nome as string) ?? "(alimento removido)", status: (a.status as string) ?? "arquivado",
      alergenicos: (a.alergenicos as string[] | null) ?? null,
      valores100: Object.fromEntries(NUTRIENTES_PREVIA.map(([k]) => [k, a[k] === null || a[k] === undefined ? null : Number(a[k])])),
    };
  });
  return { erro: null, itens };
}

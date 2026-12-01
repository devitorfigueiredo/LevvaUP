import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExercicioBib } from "@/lib/treino";

type Linha = {
  id: string; nome: string; status: string; categorias: { slug: string } | null;
  exercicio_grupos: { grupos_musculares: { nome: string } | null }[];
  exercicio_equipamentos: { equipamentos: { nome: string } | null }[];
};

// Exercícios que a RLS deixa ver: usuário comum só os publicados (revisados); a equipe de conteúdo vê
// também rascunhos, marcados como prévia (publicado = false).
export async function carregarExercicios(supabase: SupabaseClient, categorias?: string[]): Promise<(ExercicioBib & { categoria: string | null })[]> {
  const { data, error } = await supabase.from("exercicios")
    .select("id, nome, status, categorias(slug), exercicio_grupos(grupos_musculares(nome)), exercicio_equipamentos(equipamentos(nome))")
    .neq("status", "arquivado").order("nome").limit(500);
  if (error) throw error;
  return ((data ?? []) as unknown as Linha[])
    .map((e) => ({
      id: e.id, nome: e.nome, publicado: e.status === "publicado", categoria: e.categorias?.slug ?? null,
      grupos: e.exercicio_grupos.map((g) => g.grupos_musculares?.nome).filter(Boolean) as string[],
      equipamentos: e.exercicio_equipamentos.map((q) => q.equipamentos?.nome).filter(Boolean) as string[],
    }))
    .filter((e) => !categorias || (e.categoria !== null && categorias.includes(e.categoria)));
}

// Equipamentos marcados na avaliação → nomes da biblioteca. Itens comuns de casa sempre contam.
const MAPA: Record<string, string[]> = {
  halteres: ["Halteres"], elastico: ["Elástico"], colchonete: ["Colchonete"], barra: ["Barra"],
  academia: ["Halteres", "Barra", "Máquina", "Polia/cabo", "Kettlebell", "Bola suíça"],
};
export function equipamentosDaAvaliacao(v: unknown): string[] {
  const marcados = Array.isArray(v) ? (v as string[]) : [];
  return [...new Set(["Cadeira", "Parede", "Degrau", "Bastão", ...marcados.flatMap((m) => MAPA[m] ?? [])])];
}

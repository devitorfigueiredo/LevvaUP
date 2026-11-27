// Regras puras dos editores de receitas e exercícios (M04): prévia nutricional, alergênicos sugeridos,
// bloqueios de status e diferença de ligações. Sem Supabase.
import { nutrientesDe, porPorcao } from "./nutricao";
import { type Status } from "./conteudo";

export const NUTRIENTES_PREVIA = [
  ["energia_kcal", "Energia", "kcal"], ["proteina_g", "Proteína", "g"], ["carboidrato_g", "Carboidrato", "g"],
  ["lipidio_g", "Lipídios", "g"], ["fibra_g", "Fibra", "g"], ["sodio_mg", "Sódio", "mg"],
] as const;

export const AVISO_EXERCICIO = "Não recomendar automaticamente para dor persistente ou condição clínica. Exige revisão profissional antes de publicar.";

export type ItemReceita = {
  nome: string; gramas: number; status: string;
  valores100: Record<string, number | null | undefined>;
  alergenicos: string[] | null;
};

export type LinhaPrevia = {
  chave: string; rotulo: string; unidade: string;
  receita: number | null; porcao: number | null;
  parcial: string | null; // "parcial: falta X em Y"; nunca apresentado como completo
};

export function montarPrevia(itens: ItemReceita[], porcoes: number): { linhas: LinhaPrevia[]; avisos: string[] } {
  const entrada = itens.map((i) => ({
    gramas: i.gramas,
    valores100: Object.fromEntries(NUTRIENTES_PREVIA.map(([k]) => [k, i.valores100[k] ?? null])),
  }));
  const { totais } = nutrientesDe(entrada);
  const porcao = porPorcao(totais, porcoes);
  const linhas = NUTRIENTES_PREVIA.map(([chave, rotulo, unidade]): LinhaPrevia => {
    const faltam = itens.filter((i) => i.valores100[chave] == null).map((i) => i.nome);
    const total = totais[chave] ?? null;
    return {
      chave, rotulo, unidade, receita: total, porcao: porcao[chave] ?? null,
      parcial: total !== null && faltam.length ? `parcial: falta ${rotulo.toLowerCase()} em ${faltam.join(", ")}` : null,
    };
  });
  const avisos = itens.filter((i) => i.status !== "publicado")
    .map((i) => `${i.nome} não está publicado: não aparecerá para os usuários até ser publicado.`);
  return { linhas, avisos };
}

// União dos alergênicos dos alimentos; `faltam` = alimentos sem a informação (null = indisponível, nunca "sem alergênicos").
export function alergenicosSugeridos(itens: Pick<ItemReceita, "nome" | "alergenicos">[]): { lista: string[]; faltam: string[] } {
  const lista = new Set<string>();
  const faltam: string[] = [];
  for (const i of itens) {
    if (i.alergenicos === null) { if (!faltam.includes(i.nome)) faltam.push(i.nome); continue; }
    for (const a of i.alergenicos) lista.add(a.trim());
  }
  return { lista: [...lista].filter(Boolean).sort((a, b) => a.localeCompare(b, "pt-BR")), faltam };
}

type Estado = { demonstracao?: boolean; revisao_profissional?: string | null };

// Mensagem de bloqueio (ou null) para mudar o status. Demonstração nunca sai do rascunho;
// exercício só publica com revisão profissional feita (o banco só garante a parte da demonstração).
export function bloqueioStatus(tabela: string, de: Status, para: Status, e: Estado): string | null {
  if (e.demonstracao && (para === "revisao" || para === "publicado")) {
    return "Exemplo de Demonstração: não pode ser enviado para revisão nem publicado.";
  }
  if (tabela === "exercicios" && para === "publicado" && e.revisao_profissional !== "revisado") {
    return "Exercício só pode ser publicado com a revisão profissional marcada como feita.";
  }
  return de === para ? "Sem mudança." : null;
}

export const podePublicarExercicio = (e: Estado) => bloqueioStatus("exercicios", "revisao", "publicado", e) === null;

// Ligações N:N: o que inserir e o que remover para chegar ao desejado (inserir primeiro evita perder dados se algo falhar).
export function diffLigacoes(atual: string[], desejado: string[]) {
  const a = new Set(atual), d = new Set(desejado);
  return { adicionar: [...d].filter((x) => !a.has(x)), remover: [...a].filter((x) => !d.has(x)) };
}

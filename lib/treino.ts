// M13/M14 — Regras de treino e atividades. Conservadoras por padrão; sem IA.
import type { Intensidade } from "@/lib/avaliacao";

export const DIVISOES = {
  full: { rotulo: "Full Body", grupos: null as string[] | null },
  A: { rotulo: "A · Peito, ombros e tríceps", grupos: ["Peitoral", "Ombros", "Tríceps"] },
  B: { rotulo: "B · Costas e bíceps", grupos: ["Dorsais", "Trapézio", "Bíceps", "Antebraços", "Lombar"] },
  C: { rotulo: "C · Pernas, glúteos e abdômen", grupos: ["Quadríceps", "Posteriores da coxa", "Glúteos", "Panturrilhas", "Adutores", "Abdutores", "Abdômen", "Oblíquos"] },
} as const;
export type Divisao = keyof typeof DIVISOES;

// Região com dor persistente (avaliação) → grupos que a carregam: esses exercícios ficam fora.
const REGIAO_GRUPOS: Record<string, string[]> = {
  coluna: ["Lombar", "Dorsais"], pescoco: ["Trapézio"], ombro: ["Ombros", "Peitoral"],
  joelho: ["Quadríceps", "Posteriores da coxa", "Panturrilhas"], quadril: ["Glúteos", "Adutores", "Abdutores"],
  tornozelo: ["Panturrilhas"], punho: ["Antebraços"],
};

export type ExercicioBib = { id: string; nome: string; grupos: string[]; equipamentos: string[]; publicado: boolean };

export function exerciciosPermitidos(
  lista: ExercicioBib[], o: { divisao: Divisao; equipamentos: string[]; regioesComDor: string[]; intensidade: Intensidade },
): ExercicioBib[] {
  if (o.intensidade === "nenhuma") return [];
  const proibidos = new Set(o.regioesComDor.flatMap((r) => REGIAO_GRUPOS[r] ?? []));
  const alvo = DIVISOES[o.divisao].grupos;
  const disp = new Set(["Peso do corpo", ...o.equipamentos]);
  return lista.filter((e) =>
    e.grupos.length > 0 &&
    !e.grupos.some((g) => proibidos.has(g)) &&
    (!alvo || e.grupos.some((g) => (alvo as readonly string[]).includes(g))) &&
    e.equipamentos.every((q) => disp.has(q)),
  );
}

// Prescrição inicial conservadora por intensidade máxima permitida.
export function prescricaoInicial(i: Intensidade): { series: number; repeticoes: number; intervalo_s: number } {
  if (i === "leve") return { series: 2, repeticoes: 10, intervalo_s: 90 };
  if (i === "moderada") return { series: 3, repeticoes: 10, intervalo_s: 75 };
  return { series: 3, repeticoes: 12, intervalo_s: 60 };
}

export type SerieFeita = { repeticoes: number; carga_kg: number | null };
export type Sugestao = { acao: "manter" | "mais_repeticoes" | "mais_carga" | "reduzir" | "pausar"; texto: string; repeticoes: number; carga_kg: number | null };

// Progressão conservadora: só avança se completou tudo, com esforço ≤ 7 e sem desconforto relevante.
export function sugerirProgressao(
  alvo: { series: number; repeticoes: number; carga_kg: number | null },
  feitas: SerieFeita[], esforco: number | null, desconforto: number | null, intensidade: Intensidade,
): Sugestao {
  const base = { repeticoes: alvo.repeticoes, carga_kg: alvo.carga_kg };
  if (intensidade === "nenhuma") return { ...base, acao: "pausar", texto: "Exercícios suspensos até avaliação profissional." };
  if ((desconforto ?? 0) >= 4) return { ...base, acao: "pausar", texto: "Desconforto relevante: pare este exercício e procure avaliação se persistir." };
  if ((desconforto ?? 0) >= 2 || (esforco ?? 10) >= 9) {
    return { acao: "reduzir", texto: "Reduza um pouco (menos repetições ou carga) na próxima vez.", repeticoes: Math.max(6, alvo.repeticoes - 2), carga_kg: alvo.carga_kg };
  }
  const completou = feitas.length >= alvo.series && feitas.every((s) => s.repeticoes >= alvo.repeticoes);
  if (!completou || (esforco ?? 10) > 7) return { ...base, acao: "manter", texto: "Mantenha até completar todas as séries com folga." };
  const teto = intensidade === "leve" ? 12 : 15;
  if (alvo.repeticoes < teto) return { ...base, acao: "mais_repeticoes", repeticoes: alvo.repeticoes + 1, texto: "Bom! Na próxima, +1 repetição por série." };
  if (alvo.carga_kg !== null && intensidade !== "leve") {
    // +5% arredondado a 0,5 kg (mínimo 0,5 kg) e volta às repetições de base.
    const nova = Math.round((alvo.carga_kg * 1.05) * 2) / 2;
    return { acao: "mais_carga", repeticoes: 10, carga_kg: Math.max(nova, alvo.carga_kg + 0.5), texto: "Bom! Na próxima, um pouco mais de carga com 10 repetições." };
  }
  return { ...base, acao: "manter", texto: "Mantenha: no nível leve não há aumento de carga automático." };
}

// M14 — gasto energético estimado (MET × peso × horas). Sempre rotulado como aproximação.
export const ATIVIDADES_MET: Record<string, { rotulo: string; met: number; distancia: boolean }> = {
  caminhada: { rotulo: "Caminhada", met: 3.5, distancia: true },
  corrida: { rotulo: "Corrida", met: 9.8, distancia: true },
  mtb: { rotulo: "Mountain bike", met: 8.5, distancia: true },
  ergometrica: { rotulo: "Bicicleta ergométrica", met: 6.8, distancia: false },
  futebol: { rotulo: "Futebol", met: 7, distancia: false },
  natacao: { rotulo: "Natação", met: 6, distancia: true },
  danca: { rotulo: "Dança", met: 5, distancia: false },
  recreativo: { rotulo: "Esportes recreativos", met: 4, distancia: false },
  ar_livre: { rotulo: "Atividades ao ar livre", met: 4, distancia: false },
  outro: { rotulo: "Outra", met: 3.5, distancia: false },
};
export function gastoAproximado(tipo: string, minutos: number, pesoKg: number | null, bloqueado: boolean): number | null {
  const a = ATIVIDADES_MET[tipo];
  if (!a || !pesoKg || bloqueado || !(minutos > 0)) return null;
  return Math.round(a.met * pesoKg * (minutos / 60));
}
export const AVISO_GASTO = "Gasto estimado por tabela de MET (aproximação: varia com idade, ritmo, terreno e condicionamento).";

export function frequenciaSemanal(datas: string[], hoje: Date): number {
  const ini = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 6);
  const iso = `${ini.getFullYear()}-${String(ini.getMonth() + 1).padStart(2, "0")}-${String(ini.getDate()).padStart(2, "0")}`;
  return new Set(datas.filter((d) => d >= iso)).size;
}

export const AVISO_MOBILIDADE =
  "Conteúdo educativo de movimento e postura. Não é tratamento fisioterapêutico nem cura de doenças ou lesões. Com dor, procure um profissional.";

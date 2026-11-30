// Visão das bibliotecas para o usuário (M05–M07): formatação e escala de receita. Puro: sem Supabase.
// null = "indisponível"; traço (Tr) é 0 na conta mas aparece como "traço (Tr)"; total parcial nunca é apresentado como completo.
import { NUTRIENTES_PREVIA } from "./editores";
import { escalarReceita, nutrientesDe, porPorcao } from "./nutricao";
import { paraExibir } from "./unidades";

export const POR_PAGINA = 24;
export const VAZIO_BIBLIOTECA = "Nenhum conteúdo publicado ainda. Os itens aparecem aqui depois da revisão.";
export const AVISO_SEGURANCA =
  "Sentiu dor persistente, tontura ou falta de ar? Pare e procure avaliação profissional. Este conteúdo não substitui orientação individual.";
export const AVISO_TRACOS = "pode conter traços — não garantimos ausência de contaminação cruzada";

const OUTROS: Record<string, string> = {
  umidade_pct: "Umidade", colesterol_mg: "Colesterol", cinzas_g: "Cinzas", calcio_mg: "Cálcio", magnesio_mg: "Magnésio",
  manganes_mg: "Manganês", fosforo_mg: "Fósforo", ferro_mg: "Ferro", potassio_mg: "Potássio", cobre_mg: "Cobre",
  zinco_mg: "Zinco", retinol_mcg: "Retinol", re_mcg: "RE", rae_mcg: "RAE", tiamina_mg: "Tiamina",
  riboflavina_mg: "Riboflavina", piridoxina_mg: "Piridoxina", niacina_mg: "Niacina", vitamina_c_mg: "Vitamina C",
};
const ORDEM_OUTROS = Object.keys(OUTROS);

export function infoNutriente(chave: string): { rotulo: string; unidade: string } {
  const p = NUTRIENTES_PREVIA.find(([k]) => k === chave);
  if (p) return { rotulo: p[1], unidade: p[2] };
  const m = /^(.*)_(mg|mcg|g|pct|kcal)$/.exec(chave);
  const base = m ? m[1] : chave;
  return {
    rotulo: OUTROS[chave] ?? base.charAt(0).toUpperCase() + base.slice(1).replace(/_/g, " "),
    unidade: m ? (m[2] === "pct" ? "%" : m[2]) : "",
  };
}

export function formatarValor(v: number | null, unidade: string, traco = false): string {
  if (traco) return "traço (Tr)";
  if (v === null) return "indisponível";
  const casas = unidade === "kcal" ? 0 : unidade === "g" ? 1 : 2;
  return `${paraExibir(v, casas)} ${unidade}`.trim();
}

// Sem fonte conhecida não inventa citação; a TACO tem o texto fixado.
export function linhaFonte(sigla: string | null, ref: string | null): string {
  if (!sigla) return "Fonte não informada";
  const base = sigla === "TACO" ? "Fonte: TACO 4ª ed. (NEPA/UNICAMP, 2011)" : `Fonte: ${sigla}`;
  return ref ? `${base}, alimento nº ${ref}` : base;
}

export function linhaRevisao(revisadoEm: string | null): string {
  if (!revisadoEm) return "Revisão pendente";
  const d = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date(revisadoEm));
  return `Revisado em ${d}`;
}

export type AlimentoFicha = {
  porcao_ref_g: number; tracos: string[]; outros_nutrientes: Record<string, unknown>;
} & Record<string, unknown>;

export type LinhaAlimento = { chave: string; rotulo: string; por100: string; porPorcao: string };

export function linhasAlimento(a: AlimentoFicha): LinhaAlimento[] {
  const outros = Object.fromEntries(
    Object.entries(a.outros_nutrientes ?? {}).filter(([, v]) => v === null || typeof v === "number"),
  ) as Record<string, number | null>;
  const posicao = (k: string) => ORDEM_OUTROS.indexOf(k) + 1 || 99;
  const chaves = [
    ...NUTRIENTES_PREVIA.map(([k]) => k as string),
    ...Object.keys(outros).sort((x, y) => posicao(x) - posicao(y)),
  ];
  return chaves.map((chave) => {
    const { rotulo, unidade } = infoNutriente(chave);
    const bruto = chave in outros ? outros[chave] : a[chave];
    const v = bruto === null || bruto === undefined ? null : Number(bruto);
    const tr = (a.tracos ?? []).includes(chave);
    return {
      chave, rotulo,
      por100: formatarValor(v, unidade, tr),
      porPorcao: formatarValor(v === null ? null : (v * a.porcao_ref_g) / 100, unidade, tr),
    };
  });
}

// --- Receita ---
export type ItemVisao = {
  nome: string | null; // null = alimento não visível (não publicado)
  gramas: number; medida_caseira: string | null;
  valores100: Record<string, number | null> | null; // null = alimento não visível
};
export type LinhaReceita = { chave: string; rotulo: string; total: string; porPorcao: string; parcial: boolean };
export type VisaoReceita = {
  itens: { nome: string; gramas: string; medida: string | null; emRevisao: boolean }[];
  linhas: LinhaReceita[];
};

export function visaoReceita(itens: ItemVisao[], porcoesOrig: number, porcoesNovas: number): VisaoReceita {
  const escalados = escalarReceita(itens, porcoesOrig, porcoesNovas);
  const chaves = NUTRIENTES_PREVIA.map(([k]) => k as string);
  const { totais, parcial } = nutrientesDe(escalados.map((i) => ({
    gramas: i.gramas,
    valores100: Object.fromEntries(chaves.map((k) => [k, i.valores100?.[k] ?? null])),
  })));
  const pp = porPorcao(totais, porcoesNovas);
  return {
    itens: escalados.map((i) => ({
      nome: i.nome ?? "ingrediente em revisão", emRevisao: i.nome === null,
      gramas: `${paraExibir(i.gramas, 1)} g`,
      medida: porcoesNovas === porcoesOrig ? i.medida_caseira : null, // medida caseira é texto livre: não escala
    })),
    linhas: chaves.map((chave) => {
      const { rotulo, unidade } = infoNutriente(chave);
      return {
        chave, rotulo, total: formatarValor(totais[chave] ?? null, unidade),
        porPorcao: formatarValor(pp[chave] ?? null, unidade), parcial: parcial.includes(chave),
      };
    }),
  };
}

// --- Listas ---
// Escapa % _ \ para o ilike tratar o texto do usuário como literal.
export function padraoBusca(q: string | undefined): string | null {
  const t = (q ?? "").trim().slice(0, 80);
  return t ? `%${t.replace(/[\\%_]/g, "\\$&")}%` : null;
}

export function faixaDaPagina(p: string | undefined): { de: number; ate: number; pagina: number } {
  const n = Math.max(1, Math.min(10000, Math.floor(Number(p)) || 1));
  return { pagina: n, de: (n - 1) * POR_PAGINA, ate: n * POR_PAGINA - 1 };
}

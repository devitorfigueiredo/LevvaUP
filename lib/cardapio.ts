// M08 — Motor de cardápio por regras, sobre a biblioteca PUBLICADA (receitas e alimentos revisados).
// Determinístico (mesma entrada → mesmo cardápio), sem IA. Segurança primeiro: na dúvida sobre alergênico, fica fora.

import { nutrientesDe, type Totais } from "@/lib/nutricao";

export const MOMENTOS = {
  cafe: { rotulo: "Café da manhã", horario: "07:00" },
  lanche_manha: { rotulo: "Lanche da manhã", horario: "10:00" },
  almoco: { rotulo: "Almoço", horario: "12:30" },
  lanche_tarde: { rotulo: "Lanche da tarde", horario: "16:00" },
  jantar: { rotulo: "Jantar", horario: "19:30" },
  ceia: { rotulo: "Ceia", horario: "21:30" },
  sobremesa: { rotulo: "Sobremesa", horario: "13:15" },
} as const;
export type Momento = keyof typeof MOMENTOS;

// Categoria da receita (slug) → momentos em que ela cabe.
const MOMENTOS_DA_CATEGORIA: Record<string, Momento[]> = {
  "cafe-da-manha": ["cafe"],
  almoco: ["almoco"],
  jantar: ["jantar"],
  lanches: ["lanche_manha", "lanche_tarde", "ceia"],
  sobremesas: ["sobremesa"],
};
export const momentosDaReceita = (slug: string | null) => (slug && MOMENTOS_DA_CATEGORIA[slug]) || ["almoco", "jantar"];

export type Ingrediente = {
  alimentoId: string;
  nome: string;
  categoria: string | null;          // slug da categoria do alimento
  alergenicos: string[] | null;      // null = informação indisponível
  tracos: string[];
  gramas: number;
  valores100: Record<string, number | null>;
};
export type Candidata = { id: string; titulo: string; categoria: string | null; porcoes: number; itens: Ingrediente[] };

export type Preferencias = { restricoes: string[]; alergias: string[]; naoGosta: string[] };

const CARNES = ["carnes-bovinas", "aves", "carnes-suinas", "pescados"];
const FRUTOS_MAR = /camar[aã]o|lagosta|marisco|polvo|lula|siri|caranguejo|ostra|mexilh|sururu/i;
const GLUTEN_PROVAVEL = ["cereais", "industrializados", "preparacoes", "doces"];
// Categoria que, por si só, indica o alergênico (vale mesmo com alergenicos preenchido de forma incompleta).
const ALERGIA_POR_CATEGORIA: Record<string, string[]> = { leite: ["leite"], ovo: ["ovos"], peixe: ["pescados"] };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Motivo da recusa de um ingrediente (ou null se pode). Usado para explicar ao usuário.
export function motivoRecusa(i: Ingrediente, p: Preferencias): string | null {
  const cat = i.categoria ?? "";
  const r = new Set(p.restricoes);
  if ((r.has("vegetariano") || r.has("vegano")) && CARNES.includes(cat)) return "contém carne ou peixe";
  if (r.has("vegano") && ["ovos", "leite"].includes(cat)) return "contém ingrediente de origem animal";
  if (r.has("sem_lactose") && (cat === "leite" || i.alergenicos?.includes("leite"))) return "contém lactose";
  if (r.has("sem_porco") && cat === "carnes-suinas") return "contém carne de porco";
  if (r.has("sem_frutos_mar") && (FRUTOS_MAR.test(i.nome) || i.alergenicos?.includes("crustaceos"))) return "contém frutos do mar";
  if (r.has("sem_gluten")) {
    if (i.alergenicos?.some((a) => a === "trigo" || a === "gluten")) return "contém glúten";
    if (i.alergenicos === null && GLUTEN_PROVAVEL.includes(cat)) return "sem informação sobre glúten";
  }
  for (const a of p.alergias) {
    if (ALERGIA_POR_CATEGORIA[a]?.includes(cat)) return `alergia: ${a}`;
    if (i.alergenicos === null) return "sem informação de alergênicos";
    if (i.alergenicos.includes(a) || i.tracos.includes(a)) return `alergia: ${a}`;
  }
  const nome = norm(i.nome);
  const nao = p.naoGosta.map(norm).find((w) => w.length >= 3 && nome.includes(w));
  if (nao) return `você não come: ${nao}`;
  return null;
}

export function receitaPermitida(c: Candidata, p: Preferencias): { ok: boolean; motivo: string | null } {
  if (!c.itens.length) return { ok: false, motivo: "receita sem ingredientes cadastrados" };
  for (const i of c.itens) {
    const m = motivoRecusa(i, p);
    if (m) return { ok: false, motivo: m };
  }
  return { ok: true, motivo: null };
}

export type Planejada = { data: string; momento: Momento; receitaId: string; porcoes: number };

// Distribui receitas permitidas pelos dias e momentos, girando a lista para não repetir no dia seguinte.
export function gerarCardapio(
  candidatas: Candidata[], p: Preferencias, datas: string[], momentos: Momento[], porcoes = 1,
): { refeicoes: Planejada[]; semOpcao: Momento[] } {
  const permitidas = candidatas.filter((c) => receitaPermitida(c, p).ok).sort((a, b) => a.titulo.localeCompare(b.titulo) || a.id.localeCompare(b.id));
  const refeicoes: Planejada[] = [];
  const semOpcao: Momento[] = [];
  for (const m of momentos) {
    const lista = permitidas.filter((c) => momentosDaReceita(c.categoria).includes(m));
    if (!lista.length) { semOpcao.push(m); continue; }
    // deslocamento por momento: almoço e jantar não começam pela mesma receita
    const desloc = Object.keys(MOMENTOS).indexOf(m);
    datas.forEach((data, d) => refeicoes.push({ data, momento: m, receitaId: lista[(d + desloc) % lista.length].id, porcoes }));
  }
  return { refeicoes, semOpcao };
}

export function alternativas(candidatas: Candidata[], p: Preferencias, momento: Momento, atual: string): Candidata[] {
  return candidatas.filter((c) => c.id !== atual && momentosDaReceita(c.categoria).includes(momento) && receitaPermitida(c, p).ok);
}

// Ingredientes que o cardápio pede (para a lista de compras), escalados pelas porções planejadas.
export function ingredientesDoCardapio(refeicoes: { receitaId: string; porcoes: number }[], candidatas: Map<string, Candidata>) {
  const out: { alimentoId: string; nome: string; categoria: string | null; gramas: number }[] = [];
  for (const r of refeicoes) {
    const c = candidatas.get(r.receitaId);
    if (!c) continue;
    for (const i of c.itens) out.push({ alimentoId: i.alimentoId, nome: i.nome, categoria: i.categoria, gramas: (i.gramas * r.porcoes) / c.porcoes });
  }
  return out;
}

// Estimativa nutricional (TACO × gramas). Só quando apropriada ao perfil: com bloqueio, devolve null.
export function estimativaDoDia(
  refeicoes: { receitaId: string; porcoes: number }[], candidatas: Map<string, Candidata>, bloqueada: boolean,
): { totais: Totais; parcial: string[] } | null {
  if (bloqueada) return null;
  const itens = refeicoes.flatMap((r) => {
    const c = candidatas.get(r.receitaId);
    return c ? c.itens.map((i) => ({ gramas: (i.gramas * r.porcoes) / c.porcoes, valores100: i.valores100 })) : [];
  });
  return nutrientesDe(itens);
}

export const METODOLOGIA_NUTRICIONAL =
  "Estimativa = soma de (gramas do ingrediente × valor por 100 g da TACO 4ª ed. ÷ 100), escalada pelas porções planejadas. " +
  "Nutriente sem valor na tabela fica marcado como parcial (nunca conta zero). É uma aproximação educativa, não prescrição.";

export function datasDoPeriodo(inicio: Date, tipo: "dia" | "semana" | "mes"): string[] {
  const n = tipo === "dia" ? 1 : tipo === "semana" ? 7 : new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate() - inicio.getDate() + 1;
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
}

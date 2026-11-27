// Tipos, fluxo de status e validação por entidade do banco de conteúdo (importação CSV/JSON).
// Puro: sem Supabase. As colunas espelham supabase/migrations/0006_conteudo.sql.
import { lerCsv } from "./csv";
import { lerNumero } from "./unidades";

export const STATUS = ["rascunho", "revisao", "publicado", "arquivado"] as const;
export type Status = (typeof STATUS)[number];

const PROXIMOS: Record<Status, Status[]> = {
  rascunho: ["revisao", "arquivado"],
  revisao: ["publicado", "rascunho", "arquivado"],
  publicado: ["arquivado", "revisao"],
  arquivado: ["rascunho"],
};

// Publicar sempre passa pela revisão.
export function podeMudarStatus(de: Status, para: Status): boolean {
  return PROXIMOS[de].includes(para);
}

type Campo =
  | { tipo: "texto"; obrig?: boolean; max?: number; formato?: RegExp }
  | { tipo: "numero" | "inteiro"; obrig?: boolean; min?: number; max?: number }
  | { tipo: "lista" }
  | { tipo: "opcao"; obrig?: boolean; opcoes: readonly string[] };

const texto = (max: number, obrig = false): Campo => ({ tipo: "texto", obrig, max });
const nutriente: Campo = { tipo: "numero", min: 0 };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const status: Campo = { tipo: "opcao", opcoes: STATUS };

export const ENTIDADES = {
  alimento: {
    nome: texto(200, true), categoria: texto(60, true), estado: texto(40), preparo: texto(60),
    porcao_ref_g: { tipo: "numero", min: 0.001 },
    energia_kcal: nutriente, proteina_g: nutriente, lipidio_g: nutriente,
    carboidrato_g: { tipo: "numero" }, // pode ser negativo: a TACO calcula por diferença
    fibra_g: nutriente, sodio_mg: nutriente,
    descricao: texto(2000), conservacao: texto(1000), unidade_comercial: texto(100),
    alergenicos: { tipo: "lista" }, tracos: { tipo: "lista" },
    fonte: texto(20), fonte_ref: texto(40), status,
  },
  receita: {
    titulo: texto(200, true), categoria: texto(60), descricao: texto(2000),
    porcoes: { tipo: "inteiro", obrig: true, min: 1, max: 100 },
    tempo_preparo_min: { tipo: "inteiro", min: 0, max: 1440 }, modo_preparo: { tipo: "lista" }, status,
  },
  exercicio: {
    nome: texto(200, true), categoria: texto(60), descricao: texto(2000),
    posicao_inicial: texto(1000), posicao_final: texto(1000),
    sequencia: { tipo: "lista" }, orientacoes: { tipo: "lista" }, erros_comuns: { tipo: "lista" }, precaucoes: { tipo: "lista" },
    status,
  },
  midia: {
    caminho: texto(300, true), tipo: { tipo: "opcao", obrig: true, opcoes: ["imagem", "video", "animacao"] },
    descricao_alt: texto(300, true), origem: texto(300), licenca: texto(200), credito: texto(200),
    categoria: texto(60), status,
  },
  artigo: {
    titulo: texto(200, true), slug: { tipo: "texto", obrig: true, max: 120, formato: /^[a-z0-9]+(-[a-z0-9]+)*$/ },
    resumo: texto(500), corpo: texto(50000), categoria: texto(60), fonte: texto(20), status,
  },
  // Referência e substituições (painel administrativo).
  fonte: { sigla: texto(20, true), nome: texto(300, true), url: texto(500), licenca: texto(500), observacao: texto(2000) },
  categoria: {
    tipo: { tipo: "opcao", obrig: true, opcoes: ["alimento", "receita", "exercicio", "midia", "artigo"] },
    slug: { tipo: "texto", obrig: true, max: 80, formato: /^[a-z0-9]+(-[a-z0-9]+)*$/ },
    nome: texto(80, true), ordem: { tipo: "inteiro", min: 0 },
  },
  grupo: { nome: texto(80, true), ordem: { tipo: "inteiro", min: 0 } },
  equipamento: { nome: texto(80, true), ordem: { tipo: "inteiro", min: 0 } },
  substituicao: {
    alimento_id: { tipo: "texto", obrig: true, max: 36, formato: UUID }, substituto_id: { tipo: "texto", obrig: true, max: 36, formato: UUID },
    observacao: texto(500), status,
  },
} satisfies Record<string, Record<string, Campo>>;

export type Entidade = keyof typeof ENTIDADES;
export type Registro = Record<string, unknown>;
export type Resultado = { ok: true; valor: Registro } | { ok: false; erros: string[] };
export type Importacao = { validos: Registro[]; recusados: { linha: number; erros: string[] }[] };

// Converte um valor bruto (texto do CSV ou valor do JSON). Devolve [valor] ou a mensagem de erro.
function converter(c: Campo, v: unknown): [unknown] | string {
  if (c.tipo === "lista") {
    if (typeof v === "string") v = v.split("|");
    if (!Array.isArray(v) || v.some((x) => typeof x !== "string")) return "lista inválida";
    const l = (v as string[]).map((x) => x.trim()).filter(Boolean);
    return [l.length ? l : null];
  }
  if (c.tipo === "numero" || c.tipo === "inteiro") {
    if (typeof v !== "string" && typeof v !== "number" && v !== null) return "número inválido";
    let n: number | null;
    try { n = lerNumero(v); } catch (e) { return (e as Error).message; } // "número inválido" ou "número ambíguo"
    if (n === null) return c.obrig ? "obrigatório" : [null];
    if (c.tipo === "inteiro" && !Number.isInteger(n)) return "deve ser inteiro";
    if (c.min !== undefined && n < c.min) return `deve ser ≥ ${c.min}`;
    if (c.max !== undefined && n > c.max) return `deve ser ≤ ${c.max}`;
    return [n];
  }
  if (typeof v !== "string" && v !== null) return "texto inválido";
  const s = (v ?? "").trim();
  if (s === "") return c.obrig ? "obrigatório" : [null];
  if (c.tipo === "opcao") return c.opcoes.includes(s) ? [s] : "valor inválido";
  if (c.max !== undefined && s.length > c.max) return `até ${c.max} caracteres`;
  if (c.tipo === "texto" && c.formato && !c.formato.test(s)) return "formato inválido";
  return [s];
}

export function validar(entidade: Entidade, registro: Registro): Resultado {
  const campos: Record<string, Campo> = ENTIDADES[entidade];
  const erros = Object.keys(registro).filter((k) => !(k in campos)).map((k) => `${k}: campo desconhecido`);
  const valor: Registro = {};
  for (const [k, c] of Object.entries(campos)) {
    if (registro[k] === undefined) {
      if ("obrig" in c && c.obrig) erros.push(`${k}: obrigatório`);
      continue;
    }
    const r = converter(c, registro[k]);
    if (typeof r === "string") erros.push(`${k}: ${r}`);
    else valor[k] = r[0];
  }
  return erros.length ? { ok: false, erros } : { ok: true, valor };
}

// `linha` = número do registro contando o cabeçalho como 1 (igual à linha do arquivo se não houver
// linhas em branco nem quebras dentro de aspas).
export function importarCsv(entidade: Entidade, textoCsv: string): Importacao {
  const [cabecalho, ...linhas] = lerCsv(textoCsv);
  const r: Importacao = { validos: [], recusados: [] };
  if (!cabecalho) return r;
  const nomes = cabecalho.map((h) => h.trim());
  for (const h of nomes) {
    if (!(h in ENTIDADES[entidade])) throw new Error(`coluna desconhecida: ${h}`);
  }
  if (new Set(nomes).size !== nomes.length) throw new Error("coluna repetida no cabeçalho");
  linhas.forEach((l, i) => {
    const linha = i + 2;
    if (l.length !== nomes.length) {
      r.recusados.push({ linha, erros: [`esperava ${nomes.length} colunas, veio ${l.length}`] });
      return;
    }
    const v = validar(entidade, Object.fromEntries(nomes.map((h, j) => [h, l[j]])));
    if (v.ok) r.validos.push(v.valor);
    else r.recusados.push({ linha, erros: v.erros });
  });
  return r;
}

// `linha` = posição do item na lista (1 = primeiro).
export function importarJson(entidade: Entidade, textoJson: string): Importacao {
  const dados: unknown = JSON.parse(textoJson);
  if (!Array.isArray(dados)) throw new Error("o JSON deve ser uma lista de objetos");
  const r: Importacao = { validos: [], recusados: [] };
  dados.forEach((d, i) => {
    if (typeof d !== "object" || d === null || Array.isArray(d)) {
      r.recusados.push({ linha: i + 1, erros: ["não é um objeto"] });
      return;
    }
    const v = validar(entidade, d as Registro);
    if (v.ok) r.validos.push(v.valor);
    else r.recusados.push({ linha: i + 1, erros: v.erros });
  });
  return r;
}

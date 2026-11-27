// Configuração e funções puras do painel administrativo de conteúdo (M04): campos por entidade,
// campos obrigatórios ("incompletos"), parâmetros de lista, leitura de formulário, importação/exportação.
// Sem Supabase: as telas em app/admin/** só montam as consultas com o que sai daqui.
import { escreverCsv } from "./csv";
import { ENTIDADES, STATUS, type Entidade, type Registro, type Status } from "./conteudo";
import { lerNumero } from "./unidades";

export const MAX_IMPORTACAO = 2000;
export const POR_PAGINA = 25;

export type CampoPainel = {
  col: string;
  rotulo: string;
  tipo: "texto" | "area" | "numero" | "inteiro" | "opcao" | "fk" | "linhas" | "kv" | "midia";
  obrig?: boolean;
  max?: number;
  min?: number;
  opcoes?: readonly (readonly [string, string])[];
  fk?: { tabela: string; rotulo: string; tipoCategoria?: string };
  midiaTipos?: readonly string[]; // tipo "midia": tipos de mídia aceitos no espaço
  ajuda?: string;
  nenhum?: boolean; // linhas: caixa "nenhum" grava lista vazia (vazio = null = indisponível)
  naoNulo?: boolean; // linhas: vazio grava lista vazia (coluna not null)
  passo?: string;
};

export type ConfigPainel = {
  slug: string;
  tabela: string;
  entidade: Entidade;
  titulo: string;
  tituloUm: string;
  status: boolean; // tem fluxo rascunho → revisão → publicado → arquivado
  busca: string | null;
  ordemNome: string;
  colunas: string[];
  campos: CampoPainel[];
  obrigatorios: string[]; // colunas que faltam => "incompleto"
  tipoCategoria?: string; // tipo em `categorias` usado pelo filtro e pela importação
  criar: boolean;
  editar: boolean;
};

const t = (col: string, rotulo: string, extra: Partial<CampoPainel> = {}): CampoPainel => ({ col, rotulo, tipo: "texto", ...extra });
const area = (col: string, rotulo: string, extra: Partial<CampoPainel> = {}): CampoPainel => ({ col, rotulo, tipo: "area", ...extra });
const num = (col: string, rotulo: string, extra: Partial<CampoPainel> = {}): CampoPainel => ({ col, rotulo, tipo: "numero", passo: "any", ...extra });
const ordem: CampoPainel = { col: "ordem", rotulo: "Ordem", tipo: "inteiro", min: 0 };
const fk = (col: string, rotulo: string, tabela: string, rotuloCol: string, extra: Partial<CampoPainel> & { tipoCategoria?: string } = {}): CampoPainel => {
  const { tipoCategoria, ...resto } = extra;
  return { col, rotulo, tipo: "fk", fk: { tabela, rotulo: rotuloCol, tipoCategoria }, ...resto };
};
const catFk = (tipo: string, obrig = false) => fk("categoria_id", "Categoria", "categorias", "nome", { obrig, tipoCategoria: tipo });
const midia = (col: string, rotulo: string, midiaTipos: string[]): CampoPainel => ({ col, rotulo, tipo: "midia", midiaTipos, fk: { tabela: "midias", rotulo: "descricao_alt" }, ajuda: "Opcional. Só mídias da categoria Exercícios." });
const fonteFk = fk("fonte_id", "Fonte", "fontes", "sigla");

const base = { criar: true, editar: true, status: true } as const;

export const PAINEL: ConfigPainel[] = [
  {
    ...base, slug: "alimentos", tabela: "alimentos", entidade: "alimento", titulo: "Alimentos", tituloUm: "alimento",
    busca: "nome", ordemNome: "nome", tipoCategoria: "alimento",
    colunas: ["nome", "categoria_id", "fonte_id", "status", "atualizado_em"],
    obrigatorios: ["categoria_id", "descricao", "porcao_ref_g", "conservacao", "unidade_comercial", "alergenicos", "midia_id"],
    campos: [
      t("nome", "Nome", { obrig: true, max: 200 }), catFk("alimento", true), fonteFk,
      t("fonte_ref", "Código na fonte", { max: 40 }), t("estado", "Estado", { max: 40 }), t("preparo", "Preparo", { max: 60 }),
      num("porcao_ref_g", "Porção de referência (g)", { obrig: true, min: 0.001, ajuda: "Os valores abaixo são por 100 g de parte comestível." }),
      num("energia_kcal", "Energia (kcal)", { min: 0, ajuda: "Vazio = indisponível na fonte (não é zero)." }),
      num("proteina_g", "Proteína (g)", { min: 0 }), num("lipidio_g", "Lipídios (g)", { min: 0 }),
      num("carboidrato_g", "Carboidrato (g)", { ajuda: "Pode ser negativo: a TACO calcula por diferença." }),
      num("fibra_g", "Fibra (g)", { min: 0 }), num("sodio_mg", "Sódio (mg)", { min: 0 }),
      { col: "outros_nutrientes", rotulo: "Outros nutrientes (por 100 g)", tipo: "kv", ajuda: "Nome do nutriente e valor numérico." },
      { col: "tracos", rotulo: "Nutrientes em traços", tipo: "linhas", naoNulo: true, ajuda: "Um por linha." },
      area("descricao", "Descrição", { max: 2000 }), area("conservacao", "Conservação", { max: 1000 }),
      t("unidade_comercial", "Unidade comercial", { max: 100 }),
      { col: "alergenicos", rotulo: "Alergênicos", tipo: "linhas", nenhum: true, ajuda: "Um por linha. Vazio = não informado." },
      fk("midia_id", "Foto", "midias", "descricao_alt"),
    ],
  },
  {
    ...base, slug: "categorias", tabela: "categorias", entidade: "categoria", titulo: "Categorias", tituloUm: "categoria", status: false,
    busca: "nome", ordemNome: "nome", colunas: ["tipo", "nome", "slug", "ordem", "atualizado_em"], obrigatorios: [],
    campos: [
      { col: "tipo", rotulo: "Tipo", tipo: "opcao", obrig: true,
        opcoes: [["alimento", "Alimento"], ["receita", "Receita"], ["exercicio", "Exercício"], ["midia", "Mídia"], ["artigo", "Artigo"]] },
      t("slug", "Identificador (slug)", { obrig: true, max: 80, ajuda: "Minúsculas, números e hífen. Ex.: carnes-bovinas." }),
      t("nome", "Nome", { obrig: true, max: 80 }), ordem,
    ],
  },
  {
    ...base, slug: "fontes", tabela: "fontes", entidade: "fonte", titulo: "Fontes", tituloUm: "fonte", status: false,
    busca: "nome", ordemNome: "sigla", colunas: ["sigla", "nome", "licenca", "atualizado_em"], obrigatorios: [],
    campos: [
      t("sigla", "Sigla", { obrig: true, max: 20 }), t("nome", "Nome", { obrig: true, max: 300 }), t("url", "Endereço (URL)", { max: 500 }),
      area("licenca", "Licença de uso", { max: 500 }), area("observacao", "Observação", { max: 2000 }),
    ],
  },
  {
    ...base, slug: "grupos-musculares", tabela: "grupos_musculares", entidade: "grupo", titulo: "Grupos musculares", tituloUm: "grupo muscular",
    status: false, busca: "nome", ordemNome: "nome", colunas: ["nome", "ordem", "atualizado_em"], obrigatorios: [],
    campos: [t("nome", "Nome", { obrig: true, max: 80 }), ordem],
  },
  {
    ...base, slug: "equipamentos", tabela: "equipamentos", entidade: "equipamento", titulo: "Equipamentos", tituloUm: "equipamento",
    status: false, busca: "nome", ordemNome: "nome", colunas: ["nome", "ordem", "atualizado_em"], obrigatorios: [],
    campos: [t("nome", "Nome", { obrig: true, max: 80 }), ordem],
  },
  {
    ...base, slug: "artigos", tabela: "artigos", entidade: "artigo", titulo: "Artigos", tituloUm: "artigo",
    busca: "titulo", ordemNome: "titulo", tipoCategoria: "artigo", colunas: ["titulo", "categoria_id", "status", "atualizado_em"],
    obrigatorios: ["categoria_id", "resumo", "corpo", "fonte_id"],
    campos: [
      t("titulo", "Título", { obrig: true, max: 200 }), t("slug", "Identificador (slug)", { obrig: true, max: 120, ajuda: "Minúsculas, números e hífen." }),
      catFk("artigo"), fonteFk, area("resumo", "Resumo", { max: 500 }), area("corpo", "Texto", { max: 50000 }), fk("midia_id", "Imagem", "midias", "descricao_alt"),
    ],
  },
  {
    ...base, slug: "substituicoes", tabela: "substituicoes", entidade: "substituicao", titulo: "Substituições", tituloUm: "substituição",
    busca: null, ordemNome: "atualizado_em", colunas: ["alimento_id", "substituto_id", "status", "atualizado_em"], obrigatorios: ["observacao"],
    campos: [
      fk("alimento_id", "Alimento", "alimentos", "nome", { obrig: true }), fk("substituto_id", "Pode ser trocado por", "alimentos", "nome", { obrig: true }),
      area("observacao", "Observação", { max: 500 }),
    ],
  },
  {
    ...base, slug: "midias", tabela: "midias", entidade: "midia", titulo: "Mídia", tituloUm: "mídia", criar: false,
    busca: "descricao_alt", ordemNome: "descricao_alt", tipoCategoria: "midia", colunas: ["descricao_alt", "tipo", "categoria_id", "status", "atualizado_em"],
    obrigatorios: ["origem", "licenca", "credito", "categoria_id"],
    campos: [
      t("descricao_alt", "Descrição alternativa", { obrig: true, max: 300, ajuda: "Descreve a imagem para quem não a enxerga." }),
      t("origem", "Origem", { max: 300 }), t("licenca", "Licença", { max: 200 }), t("credito", "Crédito", { max: 200 }), catFk("midia"),
    ],
  },
  {
    ...base, slug: "receitas", tabela: "receitas", entidade: "receita", titulo: "Receitas", tituloUm: "receita",
    busca: "titulo", ordemNome: "titulo", tipoCategoria: "receita", colunas: ["titulo", "categoria_id", "status", "atualizado_em"],
    obrigatorios: ["categoria_id", "descricao", "modo_preparo"],
    campos: [
      t("titulo", "Título", { obrig: true, max: 200 }), catFk("receita"), area("descricao", "Descrição", { max: 2000 }),
      { col: "porcoes", rotulo: "Rendimento (porções)", tipo: "inteiro", obrig: true, min: 1, max: 100 },
      { col: "tempo_preparo_min", rotulo: "Tempo de preparo (min)", tipo: "inteiro", min: 0, max: 1440 },
      { col: "modo_preparo", rotulo: "Modo de preparo", tipo: "linhas", ajuda: "Um passo por linha, na ordem." },
      area("conservacao", "Conservação", { max: 1000 }),
      { col: "congela", rotulo: "Pode congelar?", tipo: "opcao", opcoes: [["sim", "Sim"], ["nao", "Não"]] },
      num("custo_porcao", "Custo por porção (R$)", { min: 0, ajuda: "Vazio = não informado." }),
      area("substituicoes", "Substituições possíveis", { max: 1000 }),
      { col: "alergenicos", rotulo: "Alergênicos", tipo: "linhas", nenhum: true, ajuda: "Um por linha. Veja a sugestão calculada dos alimentos abaixo; você pode editar. Vazio = não informado." },
      fk("midia_id", "Foto", "midias", "descricao_alt"),
    ],
  },
  {
    ...base, slug: "exercicios", tabela: "exercicios", entidade: "exercicio", titulo: "Exercícios", tituloUm: "exercício",
    busca: "nome", ordemNome: "nome", tipoCategoria: "exercicio", colunas: ["nome", "categoria_id", "status", "atualizado_em"],
    obrigatorios: ["categoria_id", "descricao", "posicao_inicial", "posicao_final", "sequencia"],
    campos: [
      t("nome", "Nome", { obrig: true, max: 200 }), catFk("exercicio"), area("descricao", "Descrição", { max: 2000 }),
      { col: "nivel", rotulo: "Nível", tipo: "opcao", opcoes: [["iniciante", "Iniciante"], ["intermediario", "Intermediário"], ["avancado", "Avançado"]] },
      area("posicao_inicial", "Posição inicial", { max: 1000 }), area("posicao_final", "Posição final", { max: 1000 }),
      { col: "sequencia", rotulo: "Sequência do movimento", tipo: "linhas", ajuda: "Um passo por linha." },
      { col: "orientacoes", rotulo: "Orientações", tipo: "linhas", ajuda: "Uma por linha." },
      { col: "erros_comuns", rotulo: "Erros comuns", tipo: "linhas", ajuda: "Um por linha." },
      { col: "precaucoes", rotulo: "Precauções", tipo: "linhas", ajuda: "Uma por linha." },
      fonteFk,
      { col: "revisao_profissional", rotulo: "Revisão profissional", tipo: "opcao", obrig: true,
        opcoes: [["pendente", "Pendente"], ["revisado", "Revisado por profissional"]], ajuda: "Só publica com “Revisado por profissional”." },
      midia("midia_inicio_id", "Mídia: posição inicial", ["imagem"]), midia("midia_fim_id", "Mídia: posição final", ["imagem"]),
      midia("midia_animacao_id", "Mídia: animação (GIF)", ["animacao", "imagem"]), midia("midia_video_id", "Mídia: vídeo curto", ["video"]),
    ],
  },
];

export const porSlug = (slug: string) => PAINEL.find((c) => c.slug === slug);

export const ROTULOS: Record<string, string> = {
  status: "Status", atualizado_em: "Atualizado", tipo: "Tipo", slug: "Identificador", ordem: "Ordem", sigla: "Sigla", licenca: "Licença",
  descricao_alt: "Descrição", categoria_id: "Categoria", fonte_id: "Fonte", alimento_id: "Alimento", substituto_id: "Substituto",
  nome: "Nome", titulo: "Título",
};
export const rotuloColuna = (cfg: ConfigPainel, col: string) =>
  cfg.campos.find((c) => c.col === col)?.rotulo ?? ROTULOS[col] ?? col;

export const ROTULO_STATUS: Record<Status, string> = { rascunho: "Rascunho", revisao: "Em revisão", publicado: "Publicado", arquivado: "Arquivado" };

// Botões do fluxo por status atual. Publicar sempre passa pela revisão (o banco também exige).
export function acoesDeStatus(s: Status): { para: Status; rotulo: string; perigo?: boolean }[] {
  switch (s) {
    case "rascunho": return [{ para: "revisao", rotulo: "Enviar para revisão" }];
    case "revisao": return [{ para: "publicado", rotulo: "Publicar" }, { para: "rascunho", rotulo: "Voltar para rascunho" }];
    case "publicado": return [{ para: "arquivado", rotulo: "Arquivar", perigo: true }];
    case "arquivado": return [{ para: "rascunho", rotulo: "Restaurar para rascunho" }];
  }
}

export const curto = (id: string | null | undefined) => (id ? id.slice(0, 8) : "—");
export const quem = (id: string | null | undefined, eu: string) => (!id ? "—" : id === eu ? "você" : curto(id));

// ---- Incompletos ---------------------------------------------------------------------------------
const vazio = (v: unknown) => v === null || v === undefined || (typeof v === "string" && v.trim() === "");
// Campos que faltam (rótulos). Nutriente nulo é "indisponível na fonte", não entra aqui; lista vazia ([]) conta como informada.
export function faltando(cfg: ConfigPainel, row: Registro): string[] {
  return cfg.obrigatorios.filter((c) => vazio(row[c])).map((c) => rotuloColuna(cfg, c));
}

// ---- Parâmetros da lista -------------------------------------------------------------------------
export type Parametros = { q: string; categoria: string; status: string; incompleto: boolean; pagina: number; ordem: "nome" | "atualizado" };
type SP = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function lerParametros(sp: SP): Parametros {
  const pagina = Number.parseInt(um(sp.pagina), 10);
  const st = um(sp.status);
  return {
    q: um(sp.q).trim().slice(0, 100),
    categoria: /^[0-9a-f-]{36}$/i.test(um(sp.categoria)) ? um(sp.categoria) : "",
    status: (STATUS as readonly string[]).includes(st) ? st : "",
    incompleto: um(sp.incompleto) === "1",
    pagina: Number.isFinite(pagina) && pagina > 0 ? Math.min(pagina, 100000) : 1,
    ordem: um(sp.ordem) === "nome" ? "nome" : "atualizado",
  };
}

export const paraQuery = (p: Partial<Parametros>) => {
  const u = new URLSearchParams();
  if (p.q) u.set("q", p.q);
  if (p.categoria) u.set("categoria", p.categoria);
  if (p.status) u.set("status", p.status);
  if (p.incompleto) u.set("incompleto", "1");
  if (p.ordem === "nome") u.set("ordem", "nome");
  if (p.pagina && p.pagina > 1) u.set("pagina", String(p.pagina));
  return u.toString();
};

// Parâmetros neutros que a tela aplica no cliente do Supabase.
export type Consulta = {
  ilike: [string, string] | null;
  eq: [string, string][];
  or: string | null; // ex.: "descricao.is.null,conservacao.is.null"
  ordem: { col: string; asc: boolean };
  de: number;
  ate: number;
};

export function consultaDe(cfg: ConfigPainel, p: Parametros): Consulta {
  const eq: [string, string][] = [];
  if (p.categoria && cfg.tipoCategoria) eq.push(["categoria_id", p.categoria]);
  if (p.status && cfg.status) eq.push(["status", p.status]);
  const termo = p.q.replace(/[\\%_]/g, (c) => `\\${c}`);
  const de = (p.pagina - 1) * POR_PAGINA;
  return {
    ilike: cfg.busca && termo ? [cfg.busca, `%${termo}%`] : null,
    eq,
    or: p.incompleto && cfg.obrigatorios.length ? cfg.obrigatorios.map((c) => `${c}.is.null`).join(",") : null,
    ordem: p.ordem === "nome" ? { col: cfg.ordemNome, asc: true } : { col: "atualizado_em", asc: false },
    de,
    ate: de + POR_PAGINA - 1,
  };
}

// ---- Formulário de edição ------------------------------------------------------------------------
export function lerForm(campos: CampoPainel[], fd: { get(k: string): unknown; getAll(k: string): unknown[] }) {
  const valor: Record<string, unknown> = {};
  const erros: Record<string, string> = {};
  const s = (k: string) => String(fd.get(k) ?? "").trim();
  for (const c of campos) {
    const bruto = s(c.col);
    if (c.tipo === "linhas") {
      const l = String(fd.get(c.col) ?? "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      if (l.length) valor[c.col] = l;
      else if (c.naoNulo || (c.nenhum && fd.get(`${c.col}__nenhum`) === "on")) valor[c.col] = [];
      else if (c.obrig) erros[c.col] = "obrigatório";
      else valor[c.col] = null;
    } else if (c.tipo === "kv") {
      const ks = fd.getAll(`${c.col}__k`).map((x) => String(x).trim());
      const vs = fd.getAll(`${c.col}__v`).map((x) => String(x).trim());
      const o: Record<string, number> = {};
      ks.forEach((k, i) => {
        const v = vs[i] ?? "";
        if (!k && !v) return;
        if (!k) { erros[c.col] = "falta o nome de um nutriente"; return; }
        if (k in o) { erros[c.col] = `nutriente repetido: ${k}`; return; }
        let n: number | null = null;
        try { n = lerNumero(v); } catch (e) { erros[c.col] = `${k}: ${(e as Error).message}`; return; }
        if (n === null) { erros[c.col] = `${k}: falta o valor`; return; }
        o[k] = n;
      });
      valor[c.col] = o;
    } else if (c.tipo === "numero" || c.tipo === "inteiro") {
      let n: number | null = null;
      try { n = lerNumero(bruto); } catch (e) { erros[c.col] = (e as Error).message; continue; }
      if (n === null) { if (c.obrig) erros[c.col] = "obrigatório"; else valor[c.col] = null; continue; }
      if (c.tipo === "inteiro" && !Number.isInteger(n)) erros[c.col] = "deve ser inteiro";
      else if (c.min !== undefined && n < c.min) erros[c.col] = `deve ser ≥ ${c.min}`;
      else valor[c.col] = n;
    } else {
      if (bruto === "") { if (c.obrig) erros[c.col] = "obrigatório"; else valor[c.col] = null; continue; }
      if (c.max !== undefined && bruto.length > c.max) erros[c.col] = `até ${c.max} caracteres`;
      else if (c.tipo === "opcao" && !c.opcoes?.some(([v]) => v === bruto)) erros[c.col] = "valor inválido";
      else valor[c.col] = bruto;
    }
  }
  return { valor, erros };
}

// ---- Importação / exportação ---------------------------------------------------------------------
export type MapasImportacao = { categorias: Map<string, string>; fontes: Map<string, string> }; // slug→id, sigla→id

// Registro validado por lib/conteudo.ts → linha do banco. Sempre `rascunho`: importar nunca publica.
export function paraBanco(cfg: ConfigPainel, v: Registro, m: MapasImportacao): { ok: true; linha: Registro } | { ok: false; erro: string } {
  const linha: Registro = { ...v };
  if ("categoria" in linha) {
    const slug = linha.categoria as string | null;
    delete linha.categoria;
    if (slug !== null) {
      const id = m.categorias.get(slug);
      if (!id) return { ok: false, erro: `categoria: "${slug}" não existe` };
      linha.categoria_id = id;
    }
  }
  if ("fonte" in linha) {
    const sigla = linha.fonte as string | null;
    delete linha.fonte;
    if (sigla !== null) {
      const id = m.fontes.get(sigla);
      if (!id) return { ok: false, erro: `fonte: "${sigla}" não existe` };
      linha.fonte_id = id;
    }
  }
  if (cfg.status) linha.status = "rascunho";
  if (linha.tracos === null) delete linha.tracos; // coluna not null com padrão '{}'
  return { ok: true, linha };
}

// Número do registro de cada item válido (a biblioteca só numera os recusados).
export function linhasValidas(total: number, recusadas: number[], inicio: 1 | 2): number[] {
  const r = new Set(recusadas);
  const l: number[] = [];
  for (let n = inicio; l.length + r.size < total && n < inicio + total + 1; n++) if (!r.has(n)) l.push(n);
  return l;
}

export type MapasExportacao = { categorias: Map<string, string>; fontes: Map<string, string> }; // id→slug, id→sigla

export function paraExportacao(cfg: ConfigPainel, row: Registro, m: MapasExportacao): Registro {
  const out: Registro = {};
  for (const k of Object.keys(ENTIDADES[cfg.entidade])) {
    if (k === "categoria") out[k] = m.categorias.get(row.categoria_id as string) ?? null;
    else if (k === "fonte") out[k] = m.fontes.get(row.fonte_id as string) ?? null;
    else out[k] = row[k] ?? null;
  }
  return out;
}

export function exportarCsv(cfg: ConfigPainel, linhas: Registro[]): string {
  const cols = Object.keys(ENTIDADES[cfg.entidade]);
  return escreverCsv([cols, ...linhas.map((l) => cols.map((c) => {
    const v = l[c];
    return Array.isArray(v) ? v.join("|") : (v as string | number | null);
  }))], { bom: true });
}

// Categorias de mídia pedidas para a biblioteca (criadas por botão, se faltarem).
export const CATEGORIAS_MIDIA: [slug: string, nome: string][] = [
  ["alimentos", "Alimentos"], ["receitas", "Receitas"], ["exercicios", "Exercícios"], ["anatomia", "Anatomia"],
  ["mobilidade", "Mobilidade"], ["sono", "Sono"], ["suplementos", "Suplementos"], ["identidade-visual", "Identidade visual"],
];
export const AVISO_MIDIA = "Arquivos ficam acessíveis por link mesmo em rascunho — não envie nada pessoal.";

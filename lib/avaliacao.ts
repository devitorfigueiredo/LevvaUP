// M05 — Avaliação individual. Regras fixas (sem IA): o que perguntar, quais objetivos valem e o que bloquear.
// As respostas ficam no banco; bloqueios e alertas são SEMPRE recalculados daqui (não se confia no que foi gravado).

export type Faixa = "crianca" | "adolescente" | "adulto" | "idoso";

export function faixaDaIdade(idade: number): Faixa {
  return idade < 12 ? "crianca" : idade < 18 ? "adolescente" : idade < 60 ? "adulto" : "idoso";
}

export const OBJETIVOS_E3 = {
  habitos: "Melhorar hábitos alimentares",
  emagrecimento: "Emagrecimento",
  fortalecimento: "Fortalecimento muscular",
  ganho_massa: "Ganho de massa muscular",
  condicionamento: "Condicionamento físico",
  mobilidade: "Mobilidade",
  equilibrio: "Equilíbrio",
  manutencao: "Manutenção da saúde",
  rotina: "Organização da rotina",
} as const;
export type ObjetivoE3 = keyof typeof OBJETIVOS_E3;

export const CONDICOES = {
  diabetes: "Diabetes",
  hipertensao: "Pressão alta",
  cardiaca: "Doença do coração",
  respiratoria: "Asma ou doença respiratória",
  renal: "Doença nos rins",
  osteoarticular: "Problema em ossos, articulações ou coluna",
  transtorno_alimentar: "Transtorno alimentar (atual ou passado)",
  outra: "Outra condição acompanhada por profissional",
} as const;

// Sintomas que pedem avaliação ANTES de qualquer recomendação de exercício.
export const SINTOMAS = {
  dor_peito: "Dor ou aperto no peito",
  falta_ar: "Falta de ar fora do comum",
  tontura: "Tontura ou desmaio",
  perda_peso: "Perda de peso sem explicação",
  palpitacao: "Coração acelerado ou irregular sem motivo",
} as const;

export const RESTRICOES = {
  vegetariano: "Vegetariano",
  vegano: "Vegano",
  sem_lactose: "Sem lactose",
  sem_gluten: "Sem glúten",
  sem_porco: "Sem carne de porco",
  sem_frutos_mar: "Sem frutos do mar",
} as const;

export const ALERGIAS = {
  leite: "Leite", ovo: "Ovo", amendoim: "Amendoim", castanhas: "Castanhas",
  trigo: "Trigo", soja: "Soja", peixe: "Peixe", crustaceos: "Crustáceos", gergelim: "Gergelim",
} as const;

export const EQUIPAMENTOS_CASA = {
  nenhum: "Nenhum (peso do corpo)", halteres: "Halteres", elastico: "Elástico", colchonete: "Colchonete",
  barra: "Barra", bicicleta: "Bicicleta", academia: "Acesso a academia",
} as const;

export const ATIVIDADES = {
  caminhada: "Caminhada", corrida: "Corrida", mtb: "Mountain bike", ergometrica: "Bicicleta ergométrica",
  futebol: "Futebol", natacao: "Natação", danca: "Dança", recreativo: "Esportes recreativos",
  ar_livre: "Atividades ao ar livre", musculacao: "Musculação",
} as const;

type Opcoes = Record<string, string>;
export type Pergunta = {
  id: string;
  rotulo: string;
  tipo: "numero" | "escolha" | "multipla" | "texto" | "sim_nao";
  opcoes?: Opcoes;
  min?: number;
  max?: number;
  ajuda?: string;
  faixas?: Faixa[]; // ausente = todas
};

const TODAS: Faixa[] = ["crianca", "adolescente", "adulto", "idoso"];
const MAIORES: Faixa[] = ["adolescente", "adulto", "idoso"];
const ADULTOS: Faixa[] = ["adulto", "idoso"];

export const PERGUNTAS: Pergunta[] = [
  { id: "altura_cm", rotulo: "Altura (cm)", tipo: "numero", min: 50, max: 260 },
  { id: "peso_kg", rotulo: "Peso (kg)", tipo: "numero", min: 10, max: 400, faixas: MAIORES,
    ajuda: "Opcional. Usado só para estimativas gerais; nunca para metas de peso de menores." },
  { id: "peso_kg", rotulo: "Peso (kg), registrado pelo responsável", tipo: "numero", min: 10, max: 150, faixas: ["crianca"],
    ajuda: "Opcional. Para crianças não há metas de peso nem de calorias." },
  { id: "objetivos", rotulo: "Objetivos", tipo: "multipla", opcoes: OBJETIVOS_E3 },
  { id: "gestante", rotulo: "Está gestante?", tipo: "sim_nao", faixas: MAIORES },
  { id: "restricoes", rotulo: "Preferências e restrições alimentares", tipo: "multipla", opcoes: RESTRICOES },
  { id: "alergias", rotulo: "Alergias alimentares", tipo: "multipla", opcoes: ALERGIAS },
  { id: "nao_gosta", rotulo: "Alimentos que não come ou não gosta", tipo: "texto" },
  { id: "rotina", rotulo: "Rotina principal", tipo: "escolha", faixas: ADULTOS,
    opcoes: { sentado: "Trabalho sentado", em_pe: "Trabalho em pé", fisico: "Trabalho físico", turnos: "Turnos/noite", casa: "Em casa", aposentado: "Aposentado(a)" } },
  { id: "rotina", rotulo: "Rotina principal", tipo: "escolha", faixas: ["crianca", "adolescente"],
    opcoes: { escola_manha: "Escola de manhã", escola_tarde: "Escola à tarde", integral: "Escola integral" } },
  { id: "horarios", rotulo: "Horários livres para atividade", tipo: "multipla",
    opcoes: { manha: "Manhã", almoco: "Hora do almoço", tarde: "Tarde", noite: "Noite", fim_semana: "Fim de semana" } },
  { id: "sono", rotulo: "Qualidade do sono", tipo: "escolha", opcoes: { boa: "Boa", regular: "Regular", ruim: "Ruim" } },
  { id: "experiencia", rotulo: "Experiência com exercícios", tipo: "escolha",
    opcoes: { nenhuma: "Nenhuma / parado(a)", iniciante: "Iniciante (menos de 6 meses)", intermediario: "Intermediário", avancado: "Avançado" } },
  { id: "condicoes", rotulo: "Condições de saúde acompanhadas", tipo: "multipla", opcoes: CONDICOES },
  { id: "sintomas", rotulo: "Nos últimos 30 dias sentiu algum destes?", tipo: "multipla", opcoes: SINTOMAS },
  { id: "dor_persistente", rotulo: "Tem dor que dura mais de 2 semanas ou volta sempre?", tipo: "sim_nao" },
  { id: "dor_local", rotulo: "Onde é a dor?", tipo: "multipla",
    opcoes: { coluna: "Coluna/lombar", pescoco: "Pescoço", ombro: "Ombro", joelho: "Joelho", quadril: "Quadril", tornozelo: "Tornozelo/pé", punho: "Punho/mão" } },
  { id: "limitacoes", rotulo: "Limitações físicas (descreva)", tipo: "texto" },
  { id: "liberacao", rotulo: "Tem liberação de um profissional de saúde para atividade física?", tipo: "sim_nao", faixas: TODAS },
  { id: "equipamentos", rotulo: "Equipamentos disponíveis", tipo: "multipla", opcoes: EQUIPAMENTOS_CASA },
  { id: "atividades", rotulo: "Atividades preferidas", tipo: "multipla", opcoes: ATIVIDADES },
];

export const perguntasPara = (f: Faixa) => PERGUNTAS.filter((p) => !p.faixas || p.faixas.includes(f));

export type Respostas = Record<string, string | number | boolean | string[] | null>;

// Validação na fronteira: só ids conhecidos para a faixa, valores dentro das opções e limites.
export function validarRespostas(bruto: Record<string, unknown>, f: Faixa): { ok: true; valor: Respostas } | { ok: false; erros: string[] } {
  const valor: Respostas = {};
  const erros: string[] = [];
  for (const p of perguntasPara(f)) {
    const v = bruto[p.id];
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) continue;
    if (p.tipo === "numero") {
      const n = Number(String(v).replace(",", "."));
      if (!Number.isFinite(n) || n < (p.min ?? -Infinity) || n > (p.max ?? Infinity)) erros.push(`${p.rotulo}: valor fora do intervalo`);
      else valor[p.id] = n;
    } else if (p.tipo === "sim_nao") {
      valor[p.id] = v === true || v === "sim" || v === "true";
    } else if (p.tipo === "escolha") {
      if (typeof v !== "string" || !(v in p.opcoes!)) erros.push(`${p.rotulo}: opção inválida`);
      else valor[p.id] = v;
    } else if (p.tipo === "multipla") {
      const lista = (Array.isArray(v) ? v : [v]).map(String);
      if (lista.some((x) => !(x in p.opcoes!))) erros.push(`${p.rotulo}: opção inválida`);
      else valor[p.id] = [...new Set(lista)];
    } else {
      const t = String(v).trim().slice(0, 500);
      if (t) valor[p.id] = t;
    }
  }
  return erros.length ? { ok: false, erros } : { ok: true, valor };
}

export type Intensidade = "nenhuma" | "leve" | "moderada" | "livre";
export type Bloqueio = "meta_peso" | "restricao_calorica" | "jejum" | "estimativa_calorica" | "treino_intenso" | "exercicio";

export type Resultado = {
  faixa: Faixa;
  objetivos: ObjetivoE3[];          // objetivos escolhidos e permitidos
  objetivosRecusados: ObjetivoE3[]; // escolhidos mas não permitidos para o perfil
  permitidos: ObjetivoE3[];
  bloqueios: Bloqueio[];
  intensidadeMax: Intensidade;
  regioesComDor: string[];          // exercícios com carga nessas regiões ficam fora
  alertas: string[];
};

const lista = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

export function avaliar(r: Respostas, idade: number): Resultado {
  const faixa = faixaDaIdade(idade);
  const menor = faixa === "crianca" || faixa === "adolescente";
  const gestante = r.gestante === true;
  const condicoes = lista(r.condicoes);
  const sintomas = lista(r.sintomas);
  const dor = r.dor_persistente === true;
  const liberacao = r.liberacao === true;
  const ta = condicoes.includes("transtorno_alimentar");

  const bloqueios = new Set<Bloqueio>();
  const alertas: string[] = [];

  if (menor || gestante || ta) { bloqueios.add("meta_peso"); bloqueios.add("restricao_calorica"); }
  if (menor || gestante || ta || condicoes.includes("diabetes")) bloqueios.add("jejum");
  if (menor || ta) bloqueios.add("estimativa_calorica");

  let intensidadeMax: Intensidade = "livre";
  const baixar = (i: Intensidade) => {
    const ordem: Intensidade[] = ["nenhuma", "leve", "moderada", "livre"];
    if (ordem.indexOf(i) < ordem.indexOf(intensidadeMax)) intensidadeMax = i;
  };

  if (sintomas.length) {
    // Sintoma relevante: nenhuma recomendação de exercício até avaliação, mesmo com liberação antiga.
    bloqueios.add("exercicio"); bloqueios.add("treino_intenso"); baixar("nenhuma");
    alertas.push("Você relatou sintomas que precisam de avaliação profissional antes de começar ou continuar exercícios. Procure um serviço de saúde; se for intenso ou súbito, procure atendimento de urgência.");
  }
  const condicaoDeRisco = condicoes.some((c) => ["cardiaca", "respiratoria", "renal", "diabetes", "hipertensao", "osteoarticular", "outra"].includes(c));
  if (condicaoDeRisco && !liberacao) {
    bloqueios.add("treino_intenso"); baixar("leve");
    alertas.push("Com condições de saúde acompanhadas, combine as atividades com seu médico ou profissional. Até lá, o app sugere só atividades leves.");
  }
  if (dor) {
    bloqueios.add("treino_intenso"); baixar("leve");
    alertas.push("Dor persistente deve ser avaliada por um profissional. Exercícios que carregam a região dolorida ficam fora das sugestões.");
  }
  if (gestante) {
    bloqueios.add("treino_intenso"); baixar(liberacao ? "moderada" : "leve");
    alertas.push("Na gestação, atividades e alimentação devem ser acompanhadas pelo pré-natal.");
  }
  if (ta) alertas.push("Por segurança, o app não mostra calorias, metas de peso ou restrições. Siga a orientação da sua equipe de saúde.");
  if (faixa === "crianca") { baixar("moderada"); alertas.push("Para crianças, o foco é brincar, se movimentar e comer bem, sem metas de peso ou calorias."); }
  if (faixa === "adolescente") baixar("moderada");
  if (faixa === "idoso") baixar("moderada"); // progressão conservativa: nunca "livre" automaticamente
  const exp = r.experiencia;
  if ((exp === "nenhuma" || exp === undefined) && intensidadeMax === "livre") baixar("moderada");

  const permitidos = (Object.keys(OBJETIVOS_E3) as ObjetivoE3[]).filter((o) => {
    if (o === "emagrecimento") return !menor && !gestante && !ta;
    if (o === "ganho_massa" || o === "fortalecimento") return faixa !== "crianca" && !bloqueios.has("exercicio");
    if (["condicionamento", "mobilidade", "equilibrio"].includes(o)) return !bloqueios.has("exercicio");
    return true;
  });
  const escolhidos = lista(r.objetivos) as ObjetivoE3[];
  return {
    faixa,
    objetivos: escolhidos.filter((o) => permitidos.includes(o)),
    objetivosRecusados: escolhidos.filter((o) => !permitidos.includes(o)),
    permitidos,
    bloqueios: [...bloqueios],
    intensidadeMax,
    regioesComDor: dor ? lista(r.dor_local) : [],
    alertas,
  };
}

export const AVISO_AVALIACAO =
  "Esta avaliação organiza suas preferências e cuidados. Ela não é diagnóstico e não substitui consulta com profissionais de saúde.";

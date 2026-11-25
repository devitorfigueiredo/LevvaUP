import { maiorDeIdade } from "@/lib/idade";

export const TERMOS_VERSAO = "2026-11-25";

export type Objetivo =
  | "manutencao" | "condicionamento" | "forca" | "mobilidade" | "habitos" | "sono" | "perda_peso_moderada";

export type Perfil = {
  id: string;
  nome: string;
  foto_path: string | null;
  nascimento: string | null; // AAAA-MM-DD
  altura_cm: number | null;
  peso_kg: number | null;
  objetivo: Objetivo | null;
  termos_versao: string | null;
  aceite_termos_em: string | null;
  criado_em: string;
  atualizado_em: string;
};

// Gate: nome, maioridade e aceite da versão atual dos termos. `hoje` deve ser o dia em America/Sao_Paulo.
export function perfilCompleto(
  p: Pick<Perfil, "nome" | "nascimento" | "aceite_termos_em" | "termos_versao"> | null,
  hoje?: Date,
): boolean {
  if (!p || !p.nome.trim() || !p.nascimento || !p.aceite_termos_em) return false;
  if (p.termos_versao !== TERMOS_VERSAO) return false;
  return maiorDeIdade(p.nascimento, hoje);
}

export function validarCompletarPerfil(
  d: { nome: string; nascimento: string; aceite: boolean },
  hoje?: Date,
): Partial<Record<"nome" | "nascimento" | "aceite", string>> {
  const e: Partial<Record<"nome" | "nascimento" | "aceite", string>> = {};
  if (!d.nome.trim()) e.nome = "Informe seu nome";
  else if (d.nome.trim().length > 120) e.nome = "O nome deve ter até 120 caracteres";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.nascimento)) e.nascimento = "Informe a data de nascimento";
  else if (!maiorDeIdade(d.nascimento, hoje)) e.nascimento = "É preciso ter 18 anos ou mais";
  if (!d.aceite) e.aceite = "É preciso aceitar os termos e a política de privacidade";
  return e;
}

export const OBJETIVOS: Record<Objetivo, string> = {
  manutencao: "Manutenção",
  condicionamento: "Condicionamento",
  forca: "Força",
  mobilidade: "Mobilidade",
  habitos: "Hábitos",
  sono: "Sono",
  perda_peso_moderada: "Perda de peso moderada",
};

type CampoPerfil = "nome" | "altura" | "peso" | "objetivo";

export function validarPerfil(f: Record<CampoPerfil, string>): {
  erros: Partial<Record<CampoPerfil, string>>;
  valores: { nome: string; altura_cm: number | null; peso_kg: number | null; objetivo: Objetivo | null };
} {
  const erros: Partial<Record<CampoPerfil, string>> = {};
  const nome = f.nome.trim();
  if (!nome) erros.nome = "Informe seu nome";
  else if (nome.length > 120) erros.nome = "O nome deve ter até 120 caracteres";

  let altura_cm: number | null = null;
  const a = f.altura.trim();
  if (a) {
    altura_cm = /^\d+$/.test(a) ? Number(a) : NaN;
    if (!(altura_cm >= 50 && altura_cm <= 260)) { erros.altura = "Altura entre 50 e 260 cm"; altura_cm = null; }
  }

  let peso_kg: number | null = null;
  const p = f.peso.trim().replace(",", ".");
  if (p) {
    peso_kg = /^\d+(\.\d+)?$/.test(p) ? Math.round(Number(p) * 10) / 10 : NaN;
    if (!(peso_kg >= 20 && peso_kg <= 400)) { erros.peso = "Peso entre 20 e 400 kg"; peso_kg = null; }
  }

  const objetivo = Object.hasOwn(OBJETIVOS, f.objetivo) ? (f.objetivo as Objetivo) : null;
  if (!objetivo) erros.objetivo = "Escolha um objetivo";
  return { erros, valores: { nome, altura_cm, peso_kg, objetivo } };
}

export type Familia = { id: string; nome: string; criado_por: string | null; criado_em: string };

// Linha de membros_da_familia(): só nome e papel; o perfil completo depende de compartilha_perfil.
export type Membro = { user_id: string; nome: string; papel: "admin" | "adulto"; compartilha_perfil: boolean };

export type Dependente = {
  id: string;
  familia_id: string;
  nome: string;
  nascimento: string; // AAAA-MM-DD
  criado_por: string | null;
  criado_em: string;
  atualizado_em: string;
};

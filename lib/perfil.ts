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
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.nascimento)) e.nascimento = "Informe a data de nascimento";
  else if (!maiorDeIdade(d.nascimento, hoje)) e.nascimento = "É preciso ter 18 anos ou mais";
  if (!d.aceite) e.aceite = "É preciso aceitar os termos e a política de privacidade";
  return e;
}

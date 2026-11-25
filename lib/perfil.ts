import { maiorDeIdade } from "@/lib/idade";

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

// Gate: nome, maioridade e aceite dos termos. `hoje` deve ser o dia em America/Sao_Paulo.
export function perfilCompleto(
  p: Pick<Perfil, "nome" | "nascimento" | "aceite_termos_em"> | null,
  hoje?: Date,
): boolean {
  if (!p || !p.nome.trim() || !p.nascimento || !p.aceite_termos_em) return false;
  return maiorDeIdade(p.nascimento, hoje);
}

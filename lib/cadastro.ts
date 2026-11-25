import { cpfValido } from "@/lib/cpf";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { validarCompletarPerfil } from "@/lib/perfil";
import { errosSenha } from "@/lib/senha";

export { TERMOS_VERSAO } from "@/lib/perfil";

export type DadosCadastro = { nome: string; email: string; cpf: string; nascimento: string; senha: string; aceite: boolean };
export type Estado = { erros?: Record<string, string>; ok?: boolean; valores?: Record<string, string> };

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarCadastro(d: DadosCadastro, hoje?: Date): Partial<Record<keyof DadosCadastro, string>> {
  const e: Partial<Record<keyof DadosCadastro, string>> = validarCompletarPerfil(d, hoje ?? hojeEmSaoPaulo());
  if (!EMAIL_RE.test(d.email.trim())) e.email = "Informe um e-mail válido";
  if (!cpfValido(d.cpf)) e.cpf = "CPF inválido";
  const se = errosSenha(d.senha);
  if (se.length) e.senha = se.join("; ");
  return e;
}

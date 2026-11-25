import { cpfValido } from "@/lib/cpf";
import { hojeEmSaoPaulo, maiorDeIdade } from "@/lib/idade";
import { errosSenha } from "@/lib/senha";

export { TERMOS_VERSAO } from "@/lib/perfil";

export type DadosCadastro = { nome: string; email: string; cpf: string; nascimento: string; senha: string; aceite: boolean };
export type Estado = { erros?: Record<string, string>; ok?: boolean; valores?: Record<string, string> };

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarCadastro(d: DadosCadastro, hoje?: Date): Partial<Record<keyof DadosCadastro, string>> {
  const e: Partial<Record<keyof DadosCadastro, string>> = {};
  if (!d.nome.trim()) e.nome = "Informe seu nome";
  if (!EMAIL_RE.test(d.email.trim())) e.email = "Informe um e-mail válido";
  if (!cpfValido(d.cpf)) e.cpf = "CPF inválido";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.nascimento)) e.nascimento = "Informe a data de nascimento";
  else if (!maiorDeIdade(d.nascimento, hoje ?? hojeEmSaoPaulo())) e.nascimento = "É preciso ter 18 anos ou mais";
  const se = errosSenha(d.senha);
  if (se.length) e.senha = se.join("; ");
  if (!d.aceite) e.aceite = "É preciso aceitar os termos e a política de privacidade";
  return e;
}

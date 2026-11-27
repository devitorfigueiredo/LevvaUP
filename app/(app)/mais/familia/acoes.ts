"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { Estado } from "@/lib/cadastro";
import { gerarToken, hashToken, linkDoConvite } from "@/lib/convite";
import { hojeEmSaoPaulo, idadeEm } from "@/lib/idade";
import { clienteServidor } from "@/lib/supabase/servidor";

const GENERICA = "Não foi possível concluir. Tente novamente.";
// Mensagens das RPCs que já são para o usuário; qualquer outra vira a genérica.
const CONHECIDAS = new Set([
  "O nome da família deve ter de 1 a 80 caracteres", "Você já está em uma família",
  "Só o administrador da família pode convidar", "E-mail inválido", "Papel inválido",
  "Só o administrador da família pode remover membros", "Membro não encontrado",
  "Você não está em uma família", "O nome deve ter de 1 a 120 caracteres", "Data de nascimento inválida",
  "Só um responsável pode adicionar outro", "A pessoa precisa ser da família",
  "Só o administrador da família pode assumir a responsabilidade", "Dependente não encontrado ou já tem responsável",
]);

const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const falha = (e: { message: string }): Estado => ({ erros: { geral: CONHECIDAS.has(e.message) ? e.message : GENERICA } });

async function sessao() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  return supabase;
}

// Chama a RPC e devolve o estado final; `ok` só quando não houve erro.
async function chamar(nome: string, args: Record<string, unknown>): Promise<Estado> {
  const supabase = await sessao();
  const { error } = await supabase.rpc(nome, args);
  if (error) return falha(error);
  revalidatePath("/mais/familia");
  return { ok: true };
}

export async function criarFamilia(_: Estado, form: FormData): Promise<Estado> {
  const nome = txt(form, "nome");
  if (!nome || nome.length > 80) return { erros: { nome: "Informe um nome de 1 a 80 caracteres" } };
  return chamar("criar_familia", { p_nome: nome });
}

export async function convidar(_: Estado, form: FormData): Promise<Estado> {
  const email = txt(form, "email").toLowerCase();
  const papel = txt(form, "papel");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return { erros: { email: "Informe um e-mail válido" } };
  if (papel !== "admin" && papel !== "adulto") return { erros: { papel: "Escolha o papel" } };
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (!base) return { erros: { geral: GENERICA } };
  const supabase = await sessao();
  const token = gerarToken();
  const { error } = await supabase.rpc("criar_convite", { p_email: email, p_papel: papel, p_token_hash: await hashToken(token) });
  if (error) return falha(error);
  revalidatePath("/mais/familia");
  // O link só existe neste retorno: o banco guarda apenas o hash.
  return { ok: true, valores: { link: linkDoConvite(base, token), email } };
}

export async function cancelarConvite(_: Estado, form: FormData): Promise<Estado> {
  const supabase = await sessao();
  const { error } = await supabase.from("convites").delete().eq("id", txt(form, "id"));
  if (error) return falha(error);
  revalidatePath("/mais/familia");
  return { ok: true };
}

export async function removerMembro(_: Estado, form: FormData): Promise<Estado> {
  return chamar("remover_membro", { p_user: txt(form, "user") });
}

export async function definirCompartilhamento(_: Estado, form: FormData): Promise<Estado> {
  return chamar("definir_compartilhamento", { p_compartilha: txt(form, "compartilha") === "sim" });
}

export async function criarDependente(_: Estado, form: FormData): Promise<Estado> {
  const nome = txt(form, "nome");
  const nascimento = txt(form, "nascimento");
  const erros: Record<string, string> = {};
  if (!nome || nome.length > 120) erros.nome = "Informe um nome de 1 a 120 caracteres";
  if (!(idadeEm(nascimento, hojeEmSaoPaulo()) >= 0)) erros.nascimento = "Informe uma data de nascimento válida, que já passou";
  if (Object.keys(erros).length) return { erros };
  return chamar("criar_dependente", { p_nome: nome, p_nascimento: nascimento });
}

export async function adicionarResponsavel(_: Estado, form: FormData): Promise<Estado> {
  const user = txt(form, "user");
  if (!user) return { erros: { geral: "Escolha um membro" } };
  return chamar("adicionar_responsavel", { p_dependente: txt(form, "dependente"), p_user: user });
}

export async function assumirDependente(_: Estado, form: FormData): Promise<Estado> {
  return chamar("assumir_dependente", { p_dependente: txt(form, "dependente") });
}

export async function sairDaFamilia(_: Estado, __: FormData): Promise<Estado> {
  const r = await chamar("sair_da_familia", {});
  if (!r.ok) return r;
  redirect("/mais/familia");
}

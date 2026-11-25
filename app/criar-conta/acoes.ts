"use server";
import { headers } from "next/headers";
import { permitir } from "@/lib/limite";
import { cpfHash, soDigitos } from "@/lib/cpf";
import { TERMOS_VERSAO, validarCadastro, type Estado } from "@/lib/cadastro";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

const GERAL = "Não foi possível criar a conta com esses dados.";


export async function criarConta(_: Estado, form: FormData): Promise<Estado> {
  const txt = (k: string) => String(form.get(k) ?? "");
  const d = {
    nome: txt("nome").trim(), email: txt("email").trim().toLowerCase(), cpf: txt("cpf"),
    nascimento: txt("nascimento"), senha: txt("senha"), aceite: form.get("aceite") === "on",
  };
  // CPF e senha nunca voltam; os demais campos voltam para não obrigar a redigitar
  const valores = { nome: d.nome, email: d.email, nascimento: d.nascimento };
  const falha = (geral: string): Estado => ({ erros: { geral }, valores });
  const erros = validarCadastro(d, hojeEmSaoPaulo());
  if (Object.keys(erros).length) return { erros, valores };

  const segredo = process.env.CPF_SEGREDO;
  if (!segredo || !process.env.NEXT_PUBLIC_SITE_URL || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !process.env.SUPABASE_SERVICE_KEY)
    return falha("Cadastro indisponível no momento.");

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "desconhecido";
  if (!permitir(`cadastro:${ip}`)) return falha("Muitas tentativas. Tente novamente em alguns minutos.");

  try {
    const hash = cpfHash(soDigitos(d.cpf), segredo);
    const admin = clienteAdmin();
    const { data: existe } = await admin.from("identities_private").select("id").eq("cpf_hash", hash).maybeSingle();
    if (existe) return { erros: { cpf: "CPF já cadastrado" }, valores };

    const supabase = await clienteServidor();
    const { data, error } = await supabase.auth.signUp({
      email: d.email, password: d.senha,
      options: {
        data: { nome: d.nome, nascimento: d.nascimento, termos_versao: TERMOS_VERSAO },
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/auth/callback`,
      },
    });
    // E-mail já existente pode vir sem erro e sem identities: resposta genérica, nada é apagado.
    if (error || !data.user || data.user.identities?.length === 0) return falha(GERAL);

    const { error: eId } = await admin.from("identities_private").insert({ id: data.user.id, cpf_hash: hash });
    if (eId) {
      // 23505 também ocorre se o id já tem linha (e-mail não confirmado de outra pessoa): aí não apaga nada.
      const { data: jaTinha } = await admin.from("identities_private").select("id").eq("id", data.user.id).maybeSingle();
      if (jaTinha || eId.code !== "23505") return falha(GERAL);
      const { error: eDel } = await admin.auth.admin.deleteUser(data.user.id); // usuário novo, colisão no cpf_hash
      if (eDel) console.error("deleteUser falhou", data.user.id, eDel.message);
      return { erros: { cpf: "CPF já cadastrado" }, valores };
    }
    await admin.from("audit_events").insert({ user_id: data.user.id, tipo: "cadastro" });
    return { ok: true };
  } catch {
    return falha("Cadastro indisponível no momento.");
  }
}

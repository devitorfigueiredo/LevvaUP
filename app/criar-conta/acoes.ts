"use server";
import { headers } from "next/headers";
import { permitir } from "@/lib/limite";
import { ipDaRequisicao } from "@/lib/url";
import { TERMOS_VERSAO, validarCadastro, type Estado } from "@/lib/cadastro";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

const GERAL = "Não foi possível criar a conta com esses dados.";

export async function criarConta(_: Estado, form: FormData): Promise<Estado> {
  const txt = (k: string) => String(form.get(k) ?? "");
  const d = {
    nome: txt("nome").trim(), email: txt("email").trim().toLowerCase(),
    nascimento: txt("nascimento"), senha: txt("senha"), aceite: form.get("aceite") === "on",
  };
  // a senha nunca volta; os demais campos voltam para não obrigar a redigitar
  const valores = { nome: d.nome, email: d.email, nascimento: d.nascimento };
  const falha = (geral: string): Estado => ({ erros: { geral }, valores });
  const erros = validarCadastro(d, hojeEmSaoPaulo());
  if (Object.keys(erros).length) return { erros, valores };

  if (!process.env.NEXT_PUBLIC_SITE_URL || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !process.env.SUPABASE_SERVICE_KEY)
    return falha("Cadastro indisponível no momento.");

  const ip = ipDaRequisicao(await headers());
  const admin = clienteAdmin();
  if (!(await permitir(admin, `cadastro:${ip}`, 5, 600))) return falha("Muitas tentativas. Tente novamente em alguns minutos.");

  try {
    const supabase = await clienteServidor();
    const { data, error } = await supabase.auth.signUp({
      email: d.email, password: d.senha,
      options: {
        data: { nome: d.nome, nascimento: d.nascimento, termos_versao: TERMOS_VERSAO },
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
      },
    });
    // E-mail já existente pode vir sem erro e sem identities: resposta genérica, nada é apagado.
    if (error || !data.user || data.user.identities?.length === 0) return falha(GERAL);

    await admin.from("audit_events").insert({ user_id: data.user.id, tipo: "cadastro" });
    return { ok: true };
  } catch {
    return falha("Cadastro indisponível no momento.");
  }
}

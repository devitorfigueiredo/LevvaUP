"use server";
import { redirect } from "next/navigation";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { TERMOS_VERSAO, validarCompletarPerfil } from "@/lib/perfil";
import type { Estado } from "@/lib/cadastro";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function completarPerfil(_: Estado, form: FormData): Promise<Estado> {
  const d = {
    nome: String(form.get("nome") ?? "").trim(),
    nascimento: String(form.get("nascimento") ?? ""),
    aceite: form.get("aceite") === "on",
  };
  const valores = { nome: d.nome, nascimento: d.nascimento };
  const erros = validarCompletarPerfil(d, hojeEmSaoPaulo());
  if (Object.keys(erros).length) return { erros, valores };

  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const { data, error } = await supabase.from("profiles").update({
    nome: d.nome, nascimento: d.nascimento, termos_versao: TERMOS_VERSAO, aceite_termos_em: new Date().toISOString(),
  }).eq("id", user.id).select("id");
  if (error || !data?.length) return { erros: { geral: "Não foi possível salvar. Tente novamente." }, valores };
  redirect("/hoje");
}

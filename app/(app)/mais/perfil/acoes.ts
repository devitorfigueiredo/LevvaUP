"use server";
import { redirect } from "next/navigation";
import type { Estado } from "@/lib/cadastro";
import { validarPerfil } from "@/lib/perfil";
import { clienteServidor } from "@/lib/supabase/servidor";

const txt = (f: FormData, k: string) => String(f.get(k) ?? "");

export async function salvarPerfil(_: Estado, form: FormData): Promise<Estado> {
  const bruto = { nome: txt(form, "nome"), altura: txt(form, "altura"), peso: txt(form, "peso"), objetivo: txt(form, "objetivo") };
  const { erros, valores } = validarPerfil(bruto);
  if (Object.keys(erros).length) return { erros, valores: bruto };

  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { error } = await supabase.from("profiles").update(valores).eq("id", user.id);
  if (error) return { erros: { geral: "Não foi possível salvar. Tente novamente." }, valores: bruto };
  return { ok: true, valores: bruto };
}

// Chamada depois do upload; o caminho é sempre derivado do usuário logado.
export async function registrarFoto(): Promise<boolean> {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { error } = await supabase.from("profiles").update({ foto_path: `${user.id}/avatar.webp` }).eq("id", user.id);
  return !error;
}

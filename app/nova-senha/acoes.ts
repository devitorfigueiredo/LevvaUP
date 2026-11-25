"use server";
import { redirect } from "next/navigation";
import type { Estado } from "@/lib/cadastro";
import { errosSenha } from "@/lib/senha";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function novaSenha(_: Estado, form: FormData): Promise<Estado> {
  const password = String(form.get("senha") ?? "");
  const se = errosSenha(password);
  if (se.length) return { erros: { senha: se.join("; ") } };
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    return { erros: { geral: "Indisponível no momento." } };
  try {
    const { error } = await (await clienteServidor()).auth.updateUser({ password });
    if (error) return { erros: { geral: "Não foi possível trocar a senha. Peça um novo link." } };
  } catch {
    return { erros: { geral: "Indisponível no momento." } };
  }
  redirect("/hoje");
}

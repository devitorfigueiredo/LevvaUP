"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Estado } from "@/lib/cadastro";
import { permitir } from "@/lib/limite";
import { ipDaRequisicao } from "@/lib/url";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function entrar(_: Estado, form: FormData): Promise<Estado> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("senha") ?? "");
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !process.env.SUPABASE_SERVICE_KEY)
    return { erros: { geral: "Entrada indisponível no momento." } };
  const ip = ipDaRequisicao(await headers());
  if (!(await permitir(clienteAdmin(), `login:${ip}:${email.toLowerCase()}`, 10, 600)))
    return { erros: { geral: "Muitas tentativas. Tente novamente em alguns minutos." } };
  try {
    const { error } = await (await clienteServidor()).auth.signInWithPassword({ email, password });
    if (error) {
      const naoConfirmado = error.code === "email_not_confirmed" || /email not confirmed/i.test(error.message);
      return { erros: { geral: naoConfirmado ? "Confirme seu e-mail antes de entrar." : "E-mail ou senha incorretos" } };
    }
  } catch {
    return { erros: { geral: "Entrada indisponível no momento." } };
  }
  redirect("/hoje"); // o middleware leva a /completar-perfil se faltar algo
}

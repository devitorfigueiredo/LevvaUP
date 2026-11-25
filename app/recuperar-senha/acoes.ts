"use server";
import { EMAIL_RE, type Estado } from "@/lib/cadastro";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function recuperar(_: Estado, form: FormData): Promise<Estado> {
  const email = String(form.get("email") ?? "").trim();
  if (!EMAIL_RE.test(email)) return { erros: { email: "Informe um e-mail válido" } };
  if (!process.env.NEXT_PUBLIC_SITE_URL || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    return { erros: { geral: "Recuperação indisponível no momento." } };
  try {
    await (await clienteServidor()).auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/auth/callback?proximo=/nova-senha`,
    });
  } catch {
    return { erros: { geral: "Recuperação indisponível no momento." } };
  }
  return { ok: true }; // sempre ok: não revela se o e-mail existe
}

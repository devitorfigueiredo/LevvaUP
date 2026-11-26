"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { Estado } from "@/lib/cadastro";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function aceitarConvite(_: Estado, form: FormData): Promise<Estado> {
  const token = String(form.get("token") ?? "");
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { error } = await supabase.rpc("aceitar_convite", { p_token: token });
  // Mensagem única: não revela se o convite existe, expirou ou é de outro e-mail.
  if (error) return { erros: { geral: "Convite inválido, expirado, já usado ou para outro e-mail." } };
  revalidatePath("/mais/familia");
  redirect("/mais/familia");
}

"use server";
import { cpfHash, soDigitos } from "@/lib/cpf";
import { TERMOS_VERSAO, validarCadastro, type Estado } from "@/lib/cadastro";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { clienteAdmin } from "@/lib/supabase/admin";
import { clienteServidor } from "@/lib/supabase/servidor";

const GERAL = "Não foi possível criar a conta com esses dados.";
const falha = (geral: string): Estado => ({ erros: { geral } });

export async function criarConta(_: Estado, form: FormData): Promise<Estado> {
  const txt = (k: string) => String(form.get(k) ?? "");
  const d = {
    nome: txt("nome").trim(), email: txt("email").trim().toLowerCase(), cpf: txt("cpf"),
    nascimento: txt("nascimento"), senha: txt("senha"), aceite: form.get("aceite") === "on",
  };
  const erros = validarCadastro(d, hojeEmSaoPaulo());
  if (Object.keys(erros).length) return { erros };

  const segredo = process.env.CPF_SEGREDO;
  if (!segredo || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !process.env.SUPABASE_SERVICE_KEY)
    return falha("Cadastro indisponível no momento.");

  try {
    const hash = cpfHash(soDigitos(d.cpf), segredo);
    const admin = clienteAdmin();
    const { data: existe } = await admin.from("identities_private").select("id").eq("cpf_hash", hash).maybeSingle();
    if (existe) return { erros: { cpf: "CPF já cadastrado" } };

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
      await admin.auth.admin.deleteUser(data.user.id); // conta recém-criada por nós (identities não vazio)
      return eId.code === "23505" ? { erros: { cpf: "CPF já cadastrado" } } : falha(GERAL);
    }
    await admin.from("audit_events").insert({ user_id: data.user.id, tipo: "cadastro" });
    return { ok: true };
  } catch {
    return falha("Cadastro indisponível no momento.");
  }
}

import { hashToken } from "@/lib/convite";

type ClienteRpc = { rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };

// Limite persistente no banco (tabela tentativas_acesso). A chave vai como SHA-256: IP e e-mail não ficam guardados.
// Se o banco falhar, permite (o Supabase Auth tem limite próprio) e registra só o código do erro, sem PII.
export async function permitir(db: ClienteRpc, chave: string, max: number, janelaS: number): Promise<boolean> {
  try {
    const { data, error } = await db.rpc("registrar_tentativa", { p_chave: await hashToken(chave), p_max: max, p_janela_s: janelaS });
    if (error) throw error;
    return data !== false;
  } catch (e) {
    console.error("limite de tentativas indisponível:", (e as { code?: string } | null)?.code ?? "sem código");
    return true;
  }
}

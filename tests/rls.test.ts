import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_KEY!;

describe.skipIf(!SERVICE || !URL_ || !ANON)("RLS: duas contas não enxergam os dados uma da outra", () => {
  let admin: SupabaseClient; // criado no beforeAll: o corpo do describe roda mesmo quando pulado
  const run = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const senha = `Tmp-${run}-Aa1!`;
  const emailA = `rls-a-${run}@example.com`;
  const emailB = `rls-b-${run}@example.com`;
  let idA = "", idB = "";
  let a: SupabaseClient, b: SupabaseClient;
  const arquivos: string[] = [];
  const webp = () => new Blob([new Uint8Array([0x52, 0x49, 0x46, 0x46])], { type: "image/webp" });

  async function entrar(email: string) {
    const c = createClient(URL_, ANON, { auth: { persistSession: false } });
    const { error } = await c.auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
    return c;
  }

  beforeAll(async () => {
    admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    const ca = await admin.auth.admin.createUser({ email: emailA, password: senha, email_confirm: true, user_metadata: { nome: "A" } });
    const cb = await admin.auth.admin.createUser({ email: emailB, password: senha, email_confirm: true, user_metadata: { nome: "B" } });
    idA = ca.data.user?.id ?? "";
    idB = cb.data.user?.id ?? "";
    if (ca.error || cb.error) throw ca.error ?? cb.error;
    idA = ca.data.user?.id ?? "";
    idB = cb.data.user?.id ?? "";
    const idn = await admin.from("identities_private").insert([
      { id: idA, cpf_hash: `h-a-${run}` },
      { id: idB, cpf_hash: `h-b-${run}` },
    ]);
    if (idn.error) throw idn.error;
    const rol = await admin.from("user_roles").insert({ user_id: idB, papel: "admin" });
    if (rol.error) throw rol.error;
    a = await entrar(emailA);
    b = await entrar(emailB);
    // B envia a própria foto (caminho entra na limpeza antes de qualquer asserção).
    arquivos.push(`${idB}/avatar.webp`);
    const up = await b.storage.from("avatars").upload(`${idB}/avatar.webp`, webp(), { contentType: "image/webp" });
    expect(up.error).toBeNull();
  });

  afterAll(async () => {
    if (arquivos.length) await admin.storage.from("avatars").remove(arquivos);
    if (idA) await admin.auth.admin.deleteUser(idA);
    if (idB) await admin.auth.admin.deleteUser(idB);
  });

  it("o trigger cria o perfil de A", async () => {
    const { data, error } = await a.from("profiles").select("*").eq("id", idA);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("A não lê nem altera o perfil de B", async () => {
    const lido = await a.from("profiles").select("*").eq("id", idB);
    expect(lido.error).toBeNull();
    expect(lido.data).toHaveLength(0);
    const alt = await a.from("profiles").update({ nome: "hackeado" }).eq("id", idB).select();
    expect(alt.error).toBeNull();
    expect(alt.data).toHaveLength(0);
    const { data, error } = await admin.from("profiles").select("nome").eq("id", idB).single();
    expect(error).toBeNull();
    expect(data?.nome).toBe("B");
  });

  it("A não lê identities_private, nem a própria", async () => {
    const { data, error } = await a.from("identities_private").select("*");
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("user_roles: B lê o próprio papel (controle); A não vê o de B nem insere", async () => {
    const proprio = await b.from("user_roles").select("*").eq("user_id", idB);
    expect(proprio.error).toBeNull();
    expect(proprio.data).toHaveLength(1);
    const lido = await a.from("user_roles").select("*").eq("user_id", idB);
    expect(lido.error).toBeNull();
    expect(lido.data).toHaveLength(0);
    const ins = await a.from("user_roles").insert({ user_id: idA, papel: "admin" });
    expect(ins.error).not.toBeNull();
  });

  it("A não lê audit_events", async () => {
    const { data, error } = await a.from("audit_events").select("*");
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("fotos: A não escreve nem lê na pasta de B, mas escreve na própria", async () => {
    const naB = await a.storage.from("avatars").upload(`${idB}/x.webp`, webp(), { contentType: "image/webp" });
    expect(naB.error).not.toBeNull();
    const baixa = await a.storage.from("avatars").download(`${idB}/avatar.webp`);
    expect(baixa.error).not.toBeNull();
    arquivos.push(`${idA}/avatar.webp`);
    const naA = await a.storage.from("avatars").upload(`${idA}/avatar.webp`, webp(), { contentType: "image/webp" });
    expect(naA.error).toBeNull();
  });
});

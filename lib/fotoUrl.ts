import type { SupabaseClient } from "@supabase/supabase-js";

// O caminho vem sempre do id do usuário logado, nunca do foto_path do banco.
export async function urlDaFoto(supabase: SupabaseClient, uid: string, temFoto: boolean): Promise<string | null> {
  if (!temFoto) return null;
  const { data } = await supabase.storage.from("avatars").createSignedUrl(`${uid}/avatar.webp`, 3600);
  return data?.signedUrl ?? null;
}

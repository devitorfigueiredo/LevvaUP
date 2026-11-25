import { redirect } from "next/navigation";
import { urlDaFoto } from "@/lib/fotoUrl";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormPerfil } from "./form";
import { FotoPerfil } from "./FotoPerfil";

export const metadata = { title: "Perfil" };

export default async function Page() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: p } = await supabase.from("profiles")
    .select("nome, foto_path, altura_cm, peso_kg, objetivo").eq("id", user.id).maybeSingle();
  if (!p) redirect("/completar-perfil");
  const url = await urlDaFoto(supabase, user.id, !!p.foto_path);
  return (
    <main>
      <h1>Perfil</h1>
      <FotoPerfil uid={user.id} nome={p.nome} urlInicial={url} />
      <FormPerfil p={p} />
    </main>
  );
}

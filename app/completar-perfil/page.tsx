import { redirect } from "next/navigation";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormCompletarPerfil } from "./form";
import { FormExcluir } from "../(app)/mais/conta/form";

export const metadata = { title: "Completar perfil" };

export default async function Page() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: perfil } = await supabase.from("profiles").select("nome").eq("id", user.id).maybeSingle();
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>
      <h1>Completar perfil</h1>
      <FormCompletarPerfil nome={perfil?.nome ?? ""} />
      <form action="/sair" method="post"><button className="botao">Sair</button></form>
      <h2>Excluir minha conta</h2>
      <FormExcluir />
      <p><a href="/api/exportar">Baixar meus dados</a></p>
    </main>
  );
}

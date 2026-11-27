import { redirect } from "next/navigation";
import { Publico } from "@/components/Publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormCompletarPerfil } from "./form";
import { FormExcluir } from "../(app)/mais/conta/form";

export const metadata = { title: "Completar perfil" };

export default async function Page() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: perfil } = await supabase.from("profiles").select("nome").eq("id", user.id).maybeSingle();

  const { data: membros, error } = await supabase.rpc("membros_da_familia");
  const aviso = error || !membros?.length
    ? null
    : membros.length === 1
      ? "Você é o único membro da família: a família e todos os dependentes cadastrados serão apagados junto."
      : "Você sairá da família. Se for o único administrador, outro membro vira administrador, e os dependentes sob sua responsabilidade passam para os administradores.";
  return (
    <Publico>
      <h1>Completar perfil</h1>
      <FormCompletarPerfil nome={perfil?.nome ?? ""} />
      <form action="/sair" method="post"><button className="botao botao-sec">Sair</button></form>
      <h2>Excluir minha conta</h2>
      {aviso && <p role="note"><strong>{aviso}</strong></p>}
      <FormExcluir />
      <p><a href="/api/exportar">Baixar meus dados</a></p>
    </Publico>
  );
}

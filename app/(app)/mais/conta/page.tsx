import { clienteServidor } from "@/lib/supabase/servidor";
import { FormExcluir } from "./form";

export const metadata = { title: "Minha conta" };

export default async function Page() {
  const supabase = await clienteServidor();
  const { data: membros, error } = await supabase.rpc("membros_da_familia");
  const aviso = error || !membros?.length
    ? null
    : membros.length === 1
      ? "Você é o único membro da família: a família e todos os dependentes cadastrados serão apagados junto."
      : "Você sairá da família. Se for o único administrador, outro membro vira administrador, e os dependentes sob sua responsabilidade passam para os administradores.";
  return (
    <main>
      <h1>Minha conta</h1>
      <section className="cartao">
        <h2>Exportar meus dados</h2>
        <p>Baixe um arquivo com seus dados de conta, perfil e o registro dos seus acessos.</p>
        <a href="/api/exportar" className="botao botao-sec">Baixar meus dados</a>
      </section>
      <section className="cartao" style={{ marginTop: 16 }}>
        <h2>Excluir minha conta</h2>
        <p>Isso apaga sua conta, seu perfil e sua foto. Não dá para desfazer.</p>
        {aviso && <p role="note"><strong>{aviso}</strong></p>}
        <FormExcluir />
      </section>
    </main>
  );
}

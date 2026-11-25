import { FormExcluir } from "./form";

export const metadata = { title: "Minha conta" };

export default function Page() {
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
        <FormExcluir />
      </section>
    </main>
  );
}

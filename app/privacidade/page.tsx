import Link from "next/link";
import { TERMOS_VERSAO } from "@/lib/perfil";

export const metadata = { title: "Privacidade" };

export default function Page() {
  return (
    <main style={{ maxWidth: 560, margin: "0 auto", padding: "24px 20px" }}>
      <Link href="/">Voltar</Link>
      <p role="note" className="cartao">Texto provisório, em revisão.</p>
      <h1>Privacidade</h1>
      <p>Versão {TERMOS_VERSAO}</p>
      <h2>Quais dados guardamos</h2>
      <p>Nome, e-mail, data de nascimento, altura, peso, objetivo e foto. O CPF é guardado apenas como um código irreversível, usado só para impedir cadastro duplicado.</p>
      <h2>Para que usamos</h2>
      <p>Para criar sua conta, personalizar o app e mostrar a sua evolução. Não usamos seus dados para outra finalidade.</p>
      <h2>Quem guarda</h2>
      <p>Os dados ficam no provedor Supabase, que atua como operador de armazenamento.</p>
      <h2>Anúncios e rastreadores</h2>
      <p>Não há anúncios nem rastreadores.</p>
      <h2>Limites do app</h2>
      <p>O app não substitui orientação profissional. O uso é só para maiores de 18 anos.</p>
      <h2>Seus direitos</h2>
      <p>Em Mais, Minha conta, você exporta seus dados e exclui sua conta quando quiser.</p>
      <h2>Contato</h2>
      <p>Contato a definir.</p>
    </main>
  );
}

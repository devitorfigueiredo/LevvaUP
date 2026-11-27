import Link from "next/link";
import { Publico } from "@/components/Publico";
import { TERMOS_VERSAO } from "@/lib/perfil";

export const metadata = { title: "Privacidade" };

export default function Page() {
  return (
    <Publico largo>
      <Link href="/" className="publico-voltar">Voltar</Link>
      <p role="note" className="cartao">Texto provisório, em revisão.</p>
      <h1>Privacidade</h1>
      <p>Versão {TERMOS_VERSAO}</p>
      <h2>Quais dados guardamos</h2>
      <p>Nome, e-mail, data de nascimento, altura, peso, objetivo e foto. Não pedimos documentos de identidade; a identificação das contas é interna.</p>
      <h2>Para que usamos</h2>
      <p>Para criar sua conta, personalizar o app e mostrar a sua evolução. Não usamos seus dados para outra finalidade.</p>
      <h2>Quem guarda</h2>
      <p>Os dados ficam no provedor Supabase, que atua como operador de armazenamento.</p>
      <h2>Família</h2>
      <p>Entrar em uma família é opcional. Os membros veem só o nome e o papel uns dos outros. Seu perfil (altura, peso, objetivo e data de nascimento) só fica visível para a família se você ligar o compartilhamento. O administrador da família não vê seus dados além disso.</p>
      <h2>Dependentes e crianças</h2>
      <p>Um responsável cadastra nome e data de nascimento de dependentes, inclusive crianças, que não têm login. Só os responsáveis veem esses dados. Se a família ficar vazia, a família e seus dependentes são apagados. A exportação inclui os dependentes pelos quais você é responsável.</p>
      <h2>Anúncios e rastreadores</h2>
      <p>Não há anúncios nem rastreadores.</p>
      <h2>Limites do app</h2>
      <p>O app não substitui orientação profissional. O uso é só para maiores de 18 anos.</p>
      <h2>Seus direitos</h2>
      <p>Em Mais, Minha conta, você exporta seus dados e exclui sua conta quando quiser.</p>
      <h2>Contato</h2>
      <p>Contato a definir.</p>
    </Publico>
  );
}

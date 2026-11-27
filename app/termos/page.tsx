import Link from "next/link";
import { Publico } from "@/components/Publico";
import { TERMOS_VERSAO } from "@/lib/perfil";

export const metadata = { title: "Termos de uso" };

export default function Page() {
  return (
    <Publico largo>
      <Link href="/" className="publico-voltar">Voltar</Link>
      <p role="note" className="cartao">Texto provisório, em revisão.</p>
      <h1>Termos de uso</h1>
      <p>Versão {TERMOS_VERSAO}</p>
      <ul>
        <li>O LevvaUp é para uso pessoal.</li>
        <li>O conteúdo é informativo. Ele não faz diagnóstico nem prescrição.</li>
        <li>Para saúde, alimentação e exercícios, procure um profissional habilitado.</li>
        <li>A conta é individual e intransferível.</li>
        <li>O uso é só para maiores de 18 anos.</li>
        <li>Você pode excluir sua conta a qualquer momento, em Mais, Minha conta.</li>
      </ul>
    </Publico>
  );
}

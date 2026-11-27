import Link from "next/link";
import { Publico } from "@/components/Publico";
import { FormEntrar } from "./form";
import { BotaoGoogle } from "./BotaoGoogle";

export const metadata = { title: "Entrar" };

export default function Page() {
  return (
    <Publico>
      <h1>Entrar</h1>
      <FormEntrar />
      <BotaoGoogle />
      <p><Link href="/recuperar-senha">Esqueci minha senha</Link></p>
      <p>Não tem conta? <Link href="/criar-conta">Criar conta</Link></p>
    </Publico>
  );
}

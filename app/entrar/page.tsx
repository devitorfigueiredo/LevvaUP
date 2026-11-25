import Link from "next/link";
import { FormEntrar } from "./form";

export const metadata = { title: "Entrar" };

export default function Page() {
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>
      <h1>Entrar</h1>
      <FormEntrar />
      {/* Task 6: botão "Entrar com Google" entra aqui. */}
      <p><Link href="/recuperar-senha">Esqueci minha senha</Link></p>
      <p>Não tem conta? <Link href="/criar-conta">Criar conta</Link></p>
    </main>
  );
}

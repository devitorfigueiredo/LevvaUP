import Link from "next/link";
import { FormCadastro } from "./form";

export const metadata = { title: "Criar conta" };

export default function Page() {
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>
      <h1>Criar conta</h1>
      <FormCadastro />
      <p>Já tem conta? <Link href="/entrar">Entrar</Link></p>
    </main>
  );
}

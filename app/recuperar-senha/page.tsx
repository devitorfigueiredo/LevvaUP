import Link from "next/link";
import { FormRecuperar } from "./form";

export const metadata = { title: "Recuperar senha" };

export default function Page() {
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>
      <h1>Recuperar senha</h1>
      <FormRecuperar />
      <p><Link href="/entrar">Voltar para entrar</Link></p>
    </main>
  );
}

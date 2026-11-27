import Link from "next/link";
import { Publico } from "@/components/Publico";
import { FormRecuperar } from "./form";

export const metadata = { title: "Recuperar senha" };

export default function Page() {
  return (
    <Publico>
      <h1>Recuperar senha</h1>
      <FormRecuperar />
      <p><Link href="/entrar">Voltar para entrar</Link></p>
    </Publico>
  );
}

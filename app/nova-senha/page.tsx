import { Publico } from "@/components/Publico";
import { FormNovaSenha } from "./form";

export const metadata = { title: "Nova senha" };

export default function Page() {
  return (
    <Publico>
      <h1>Nova senha</h1>
      <FormNovaSenha />
    </Publico>
  );
}

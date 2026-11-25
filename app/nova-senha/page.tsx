import { FormNovaSenha } from "./form";

export const metadata = { title: "Nova senha" };

export default function Page() {
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>
      <h1>Nova senha</h1>
      <FormNovaSenha />
    </main>
  );
}

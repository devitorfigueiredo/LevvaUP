import Link from "next/link";
import { clienteServidor } from "@/lib/supabase/servidor";
import { FormAceitar } from "./form";

// O token só aparece no caminho: sem indexação e sem Referer para outros sites.
export const metadata = { title: "Convite de família", robots: { index: false }, referrer: "no-referrer" as const };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <main>
      <h1>Convite para a família</h1>
      {user ? (
        <>
          <p>Você foi convidado(a) para entrar em uma família no Vida em Família. O convite só vale para o e-mail que foi convidado.</p>
          <FormAceitar token={token} />
        </>
      ) : (
        <>
          <p>Entre ou crie sua conta com o e-mail convidado e abra este link de novo.</p>
          <nav style={{ display: "grid", gap: 12 }}>
            <Link href="/entrar" className="botao">Entrar</Link>
            <Link href="/criar-conta" className="botao botao-sec">Criar conta</Link>
          </nav>
        </>
      )}
    </main>
  );
}

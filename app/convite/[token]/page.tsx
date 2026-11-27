import Link from "next/link";
import { Publico } from "@/components/Publico";
import { clienteServidor } from "@/lib/supabase/servidor";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { perfilCompleto } from "@/lib/perfil";
import { FormAceitar } from "./form";

// O token só aparece no caminho: sem indexação e sem Referer para outros sites.
export const metadata = { title: "Convite de família", robots: { index: false }, referrer: "no-referrer" as const };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: perfil } = user
    ? await supabase.from("profiles").select("nome, nascimento, aceite_termos_em, termos_versao").eq("id", user.id).maybeSingle()
    : { data: null };
  const completo = perfilCompleto(perfil, hojeEmSaoPaulo());
  return (
    <Publico>
      <h1>Convite para a família</h1>
      {user && !completo ? (
        <>
          <p>Complete seu perfil e abra o link de novo.</p>
          <Link href="/completar-perfil" className="botao">Completar perfil</Link>
        </>
      ) : user ? (
        <>
          <p>Você foi convidado(a) para entrar em uma família no LevvaUp. O convite só vale para o e-mail que foi convidado.</p>
          <FormAceitar token={token} />
        </>
      ) : (
        <>
          <p>Entre ou crie sua conta com o e-mail convidado e abra este link de novo.</p>
          <nav className="acoes-grade">
            <Link href="/entrar" className="botao">Entrar</Link>
            <Link href="/criar-conta" className="botao botao-sec">Criar conta</Link>
          </nav>
        </>
      )}
    </Publico>
  );
}

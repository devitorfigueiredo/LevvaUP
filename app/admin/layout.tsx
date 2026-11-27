import Link from "next/link";
import { redirect } from "next/navigation";
import { Icone } from "@/components/Icone";
import { Logo } from "@/components/Logo";
import { PAINEL } from "@/lib/painel";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata = { title: "Painel de conteúdo", robots: { index: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  // Conveniência da tela: quem manda de verdade é a RLS (`privado.sou_conteudo()`).
  const { data: papel, error } = await supabase.from("user_roles").select("papel").eq("user_id", user.id).eq("papel", "conteudo").maybeSingle();
  if (error || !papel) {
    return (
      <main className="publico">
        <div className="publico-caixa">
          <h1>Acesso restrito</h1>
          <p>Esta área é só para quem cuida do conteúdo do LevvaUp.</p>
          <Link href="/hoje" className="botao">Voltar ao aplicativo</Link>
        </div>
      </main>
    );
  }
  return (
    <div className="admin">
      <aside className="admin-menu">
        <Link href="/admin" className="nav-logo" aria-label="Painel de conteúdo"><Logo altura={40} /></Link>
        <nav aria-label="Entidades de conteúdo">
          <ul className="nav-lista">
            {PAINEL.map((c) => (
              <li key={c.slug}><Link href={`/admin/${c.slug}`} className="nav-item">{c.titulo}</Link></li>
            ))}
          </ul>
        </nav>
        <Link href="/hoje" className="nav-item admin-voltar"><Icone nome="seta" /> Voltar ao aplicativo</Link>
      </aside>
      <div className="admin-conteudo">{children}</div>
    </div>
  );
}

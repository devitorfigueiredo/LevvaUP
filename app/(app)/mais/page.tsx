import Link from "next/link";
import { Icone, type NomeIcone } from "@/components/Icone";

export const metadata = { title: "Mais" };

const LINKS: { href: string; nome: string; icone: NomeIcone }[] = [
  { href: "/mais/perfil", nome: "Perfil", icone: "editar" },
  { href: "/avaliacao", nome: "Avaliação individual", icone: "habito" },
  { href: "/mais/familia", nome: "Família", icone: "familia" },
  { href: "/mais/aparencia", nome: "Aparência", icone: "aparencia" },
  { href: "/mais/conta", nome: "Minha conta", icone: "conta" },
  { href: "/termos", nome: "Termos", icone: "info" },
  { href: "/privacidade", nome: "Privacidade", icone: "info" },
];

export default function Page() {
  return (
    <main>
      <h1>Mais</h1>
      <nav aria-label="Mais opções">
        <ul className="lista-links">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href}><Icone nome={l.icone} />{l.nome}<Icone nome="seta" tamanho={18} className="seta" /></Link>
            </li>
          ))}
        </ul>
      </nav>
      <form action="/sair" method="post">
        <button className="botao botao-sec" style={{ width: "100%" }}><Icone nome="sair" tamanho={20} />Sair</button>
      </form>
    </main>
  );
}

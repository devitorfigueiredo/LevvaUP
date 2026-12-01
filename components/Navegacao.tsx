"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone, type NomeIcone } from "./Icone";
import { Logo } from "./Logo";
import { Preferencias } from "./Preferencias";

const ITENS: { href: string; nome: string; icone: NomeIcone }[] = [
  { href: "/hoje", nome: "Hoje", icone: "hoje" },
  { href: "/alimentacao", nome: "Alimentação", icone: "alimentacao" },
  { href: "/compras", nome: "Compras", icone: "compras" },
  { href: "/movimento", nome: "Movimento", icone: "movimento" },
  { href: "/evolucao", nome: "Evolução", icone: "evolucao" },
  { href: "/mais", nome: "Mais", icone: "mais" },
];

// Uma só lista de links: barra inferior no celular, menu lateral (com logo e preferências) a partir de 1024px.
export function Navegacao() {
  const caminho = usePathname();
  return (
    <nav aria-label="Menu principal" className="nav">
      <div className="nav-topo">
        <Link href="/hoje" className="nav-logo" aria-label="LevvaUp, Hoje"><Logo altura={48} /></Link>
      </div>
      <ul className="nav-lista">
        {ITENS.map((i) => {
          const ativo = caminho === i.href || caminho.startsWith(i.href + "/");
          return (
            <li key={i.href}>
              <Link href={i.href} className="nav-item" aria-current={ativo ? "page" : undefined}>
                <Icone nome={i.icone} />
                {i.nome}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="nav-topo" style={{ marginTop: "auto", marginBottom: 0 }}>
        <Preferencias compacto id="nav" />
      </div>
    </nav>
  );
}

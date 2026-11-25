"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const P = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ITENS = [
  { href: "/hoje", nome: "Hoje", icone: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" /></> },
  { href: "/alimentacao", nome: "Alimentação", icone: <><path d="M12 7c-3-3-8 0-6 6 1 3 3 6 6 5 3 1 5-2 6-5 2-6-3-9-6-6z" /><path d="M12 7c0-2 1-3 3-4" /></> },
  { href: "/movimento", nome: "Movimento", icone: <><circle cx="13" cy="4" r="2" /><path d="M7 21l3-6 3 2v5M10 15l-1-5 4-2 3 4h3M9 10l-3 2" /></> },
  { href: "/evolucao", nome: "Evolução", icone: <path d="M3 17l6-6 4 4 8-8M15 7h6v6" /> },
  { href: "/mais", nome: "Mais", icone: <><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></> },
];

export function MenuInferior() {
  const caminho = usePathname();
  return (
    <nav aria-label="Menu principal" style={{
      position: "fixed", left: 0, right: 0, bottom: 0, display: "flex", background: "var(--cor-fundo)",
      borderTop: "1px solid var(--cor-borda)", paddingBottom: "env(safe-area-inset-bottom)",
    }}>
      {ITENS.map((i) => {
        const ativo = caminho === i.href || caminho.startsWith(i.href + "/");
        return (
          <Link key={i.href} href={i.href} aria-current={ativo ? "page" : undefined} style={{
            flex: 1, minHeight: 56, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            gap: 2, fontSize: 12, textDecoration: "none", color: ativo ? "var(--cor-primaria)" : "var(--cor-texto)",
            fontWeight: ativo ? 700 : 400,
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...P}>{i.icone}</svg>
            {i.nome}
          </Link>
        );
      })}
    </nav>
  );
}

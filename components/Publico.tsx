import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Logo";

// Moldura das telas públicas: logo, fundo areia e formulário em cartão.
export function Publico({ children, largo, semCartao }: { children: ReactNode; largo?: boolean; semCartao?: boolean }) {
  return (
    <div className="publico">
      <main className={`publico-caixa${largo ? " largo" : ""}`}>
        <div className="publico-logo"><Link href="/" aria-label="LevvaUp, página inicial"><Logo altura={72} /></Link></div>
        {semCartao ? children : <div className="card">{children}</div>}
      </main>
    </div>
  );
}

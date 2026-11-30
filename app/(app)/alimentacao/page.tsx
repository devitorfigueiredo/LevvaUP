import Link from "next/link";
import { Icone } from "@/components/Icone";

export const metadata = { title: "Alimentação" };

export default function Page() {
  return (
    <main>
      <h1>Alimentação</h1>
      <div className="grade-cards">
        <Link className="card" href="/biblioteca/alimentos">
          <span className="card-titulo"><Icone nome="alimentacao" tamanho={20} />Biblioteca de alimentos</span>
          <span className="card-apoio">Valores nutricionais com fonte (TACO), por 100 g e por porção.</span>
        </Link>
        <Link className="card" href="/biblioteca/receitas">
          <span className="card-titulo"><Icone nome="biblioteca" tamanho={20} />Receitas</span>
          <span className="card-apoio">Ingredientes, porções ajustáveis e nutrição calculada.</span>
        </Link>
      </div>
      <p className="card-apoio">Cardápio, geladeira e lista de compras chegam na E3.</p>
    </main>
  );
}

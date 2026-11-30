import Link from "next/link";
import { Icone } from "@/components/Icone";

export const metadata = { title: "Movimento" };

export default function Page() {
  return (
    <main>
      <h1>Movimento</h1>
      <div className="grade-cards">
        <Link className="card" href="/biblioteca/exercicios">
          <span className="card-titulo"><Icone nome="movimento" tamanho={20} />Biblioteca de exercícios</span>
          <span className="card-apoio">Execução, erros comuns, precauções e alternativas — tudo revisado por profissional.</span>
        </Link>
      </div>
      <p className="card-apoio">Treinos, musculação, esportes e mobilidade chegam na E3.</p>
    </main>
  );
}

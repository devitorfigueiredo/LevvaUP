import { escolherPerfil } from "@/app/(app)/hoje/acoes";
import type { PerfilSelecionado } from "@/lib/perfilSelecionado";

// Troca entre "Eu" e os dependentes sob minha responsabilidade (só aparece se houver dependentes).
export function SeletorPerfil({ perfil, dependentes }: { perfil: PerfilSelecionado; dependentes: { id: string; nome: string }[] }) {
  if (!dependentes.length) return null;
  return (
    <form action={escolherPerfil} className="seletor-perfil" role="group" aria-label="Perfil exibido">
      <button name="perfil" value="eu" aria-pressed={perfil.tipo === "eu"}>Eu</button>
      {dependentes.map((d) => (
        <button key={d.id} name="perfil" value={d.id} aria-pressed={perfil.tipo === "dependente" && perfil.id === d.id}>{d.nome}</button>
      ))}
    </form>
  );
}

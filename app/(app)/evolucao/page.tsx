import { EstadoVazio } from "@/components/EstadoVazio";

export const metadata = { title: "Evolução" };

export default function Page() {
  return (
    <main>
      <h1>Evolução</h1>
      <EstadoVazio icone="evolucao" titulo="Em breve" texto="Esta área chega nas próximas fases." />
    </main>
  );
}

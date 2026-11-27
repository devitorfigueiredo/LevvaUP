import { EstadoVazio } from "@/components/EstadoVazio";

export const metadata = { title: "Alimentação" };

export default function Page() {
  return (
    <main>
      <h1>Alimentação</h1>
      <EstadoVazio icone="alimentacao" titulo="Em breve" texto="Esta área chega nas próximas fases." />
    </main>
  );
}

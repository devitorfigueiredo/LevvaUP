import { EstadoVazio } from "@/components/EstadoVazio";

export const metadata = { title: "Movimento" };

export default function Page() {
  return (
    <main>
      <h1>Movimento</h1>
      <EstadoVazio icone="movimento" titulo="Em breve" texto="Esta área chega nas próximas fases." />
    </main>
  );
}

import { Preferencias } from "@/components/Preferencias";

export const metadata = { title: "Aparência" };

export default function Page() {
  return (
    <main>
      <h1>Aparência</h1>
      <p className="lema">As escolhas ficam salvas só neste aparelho.</p>
      <section className="card"><Preferencias id="pag" /></section>
    </main>
  );
}

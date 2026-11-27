import { Navegacao } from "@/components/Navegacao";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      <Navegacao />
      <div className="conteudo">{children}</div>
    </div>
  );
}

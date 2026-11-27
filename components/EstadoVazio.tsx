import { Icone, type NomeIcone } from "./Icone";

export function EstadoVazio({ icone, titulo, texto }: { icone: NomeIcone; titulo: string; texto?: string }) {
  return (
    <div className="vazio card">
      <Icone nome={icone} tamanho={40} />
      <strong>{titulo}</strong>
      {texto && <p>{texto}</p>}
    </div>
  );
}

"use client";
// "Salvar como PDF" pelo diálogo de impressão do próprio navegador (sem biblioteca nem serviço externo).
export function Imprimir() {
  return <button type="button" className="botao botao-sec" onClick={() => window.print()}>Exportar PDF</button>;
}

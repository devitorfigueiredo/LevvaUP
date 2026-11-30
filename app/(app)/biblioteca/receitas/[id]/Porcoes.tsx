"use client";
import { useState } from "react";
import { visaoReceita, type ItemVisao } from "@/lib/biblioteca";

// Recalcula quantidades e nutrição no navegador, sem ida ao servidor.
export function Porcoes({ itens, porcoes }: { itens: ItemVisao[]; porcoes: number }) {
  const [n, setN] = useState(porcoes);
  const v = visaoReceita(itens, porcoes, n);
  const algumParcial = v.linhas.some((l) => l.parcial);
  return (
    <>
      <div className="stepper" role="group" aria-label="Número de porções">
        <button type="button" onClick={() => setN(n - 1)} disabled={n <= 1} aria-label="Menos uma porção">−</button>
        <span aria-live="polite">{n} {n === 1 ? "porção" : "porções"}</span>
        <button type="button" onClick={() => setN(n + 1)} disabled={n >= 20} aria-label="Mais uma porção">+</button>
      </div>
      <h2>Ingredientes</h2>
      {v.itens.length === 0 ? <p>Ingredientes ainda não cadastrados.</p> : (
        <ul>
          {v.itens.map((i, k) => (
            <li key={k}>{i.nome} — {i.gramas}{i.medida ? ` (${i.medida})` : ""}
              {i.emRevisao && <span className="selo-parcial"> em revisão</span>}</li>
          ))}
        </ul>
      )}
      <table className="tabela-nutri">
        <caption>Informação nutricional calculada{algumParcial && <span className="selo-parcial"> parcial</span>}</caption>
        <thead><tr><th scope="col">Nutriente</th><th scope="col">Receita</th><th scope="col">Porção</th></tr></thead>
        <tbody>
          {v.linhas.map((l) => (
            <tr key={l.chave}><th scope="row">{l.rotulo}{l.parcial && " *"}</th><td>{l.total}</td><td>{l.porPorcao}</td></tr>
          ))}
        </tbody>
      </table>
      {algumParcial && <p className="card-apoio">* parcial: algum ingrediente não tem esse valor na fonte ou está em revisão.</p>}
    </>
  );
}

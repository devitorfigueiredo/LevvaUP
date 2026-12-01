"use client";
import { useActionState } from "react";
import type { Pergunta, Respostas } from "@/lib/avaliacao";
import { salvarAvaliacao } from "./acoes";

export function FormAvaliacao({ perguntas, respostas }: { perguntas: Pergunta[]; respostas: Respostas }) {
  const [estado, acao, pendente] = useActionState(salvarAvaliacao, {});
  return (
    <form action={acao} noValidate>
      {estado.erros?.map((e) => <p key={e} className="erro" role="alert">{e}</p>)}
      {estado.ok && <p role="status">Avaliação salva. As sugestões já usam as novas respostas.</p>}
      {perguntas.map((p) => {
        const v = respostas[p.id];
        if (p.tipo === "multipla") {
          const marcados = Array.isArray(v) ? v : [];
          return (
            <fieldset key={p.id + p.rotulo} className="opcoes lista">
              <legend>{p.rotulo}</legend>
              {Object.entries(p.opcoes!).map(([k, r]) => (
                <label key={k}><input type="checkbox" name={p.id} value={k} defaultChecked={marcados.includes(k)} />{r}</label>
              ))}
            </fieldset>
          );
        }
        if (p.tipo === "sim_nao") {
          return (
            <fieldset key={p.id + p.rotulo} className="opcoes compacto">
              <legend>{p.rotulo}</legend>
              <label><input type="radio" name={p.id} value="sim" defaultChecked={v === true} />Sim</label>
              <label><input type="radio" name={p.id} value="nao" defaultChecked={v === false} />Não</label>
            </fieldset>
          );
        }
        if (p.tipo === "escolha") {
          return (
            <p key={p.id + p.rotulo}>
              <label htmlFor={p.id}>{p.rotulo}</label>
              <select id={p.id} name={p.id} className="campo" defaultValue={typeof v === "string" ? v : ""}>
                <option value="">Escolha...</option>
                {Object.entries(p.opcoes!).map(([k, r]) => <option key={k} value={k}>{r}</option>)}
              </select>
            </p>
          );
        }
        return (
          <p key={p.id + p.rotulo}>
            <label htmlFor={p.id}>{p.rotulo}</label>
            {p.tipo === "texto" ? (
              <textarea id={p.id} name={p.id} className="campo" rows={2} maxLength={500} defaultValue={typeof v === "string" ? v : ""} />
            ) : (
              <input id={p.id} name={p.id} className="campo" inputMode="decimal" defaultValue={v == null ? "" : String(v).replace(".", ",")}
                aria-describedby={p.ajuda ? `${p.id}-ajuda` : undefined} />
            )}
            {p.ajuda && <span id={`${p.id}-ajuda`} className="dica">{p.ajuda}</span>}
          </p>
        );
      })}
      <button className="botao" disabled={pendente}>{pendente ? "Salvando..." : "Salvar avaliação"}</button>
    </form>
  );
}

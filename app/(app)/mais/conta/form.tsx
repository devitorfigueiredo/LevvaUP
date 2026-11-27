"use client";
import { useActionState } from "react";
import { excluirConta } from "./acoes";

export function FormExcluir() {
  const [estado, acao, pendente] = useActionState(excluirConta, {});
  const e = estado.erros ?? {};
  return (
    <form action={acao} noValidate>
      {e.geral && <p className="erro" role="alert">{e.geral}</p>}
      <p>
        <label htmlFor="confirmacao">Para confirmar, digite EXCLUIR</label>
        <input id="confirmacao" name="confirmacao" className="campo" autoComplete="off" aria-invalid={!!e.confirmacao}
          aria-describedby={e.confirmacao ? "confirmacao-erro" : undefined} />
        {e.confirmacao && <span id="confirmacao-erro" className="erro" role="alert">{e.confirmacao}</span>}
      </p>
      <button className="botao botao-perigo" disabled={pendente}>{pendente ? "Excluindo..." : "Excluir minha conta"}</button>
    </form>
  );
}

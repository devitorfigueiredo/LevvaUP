"use client";
import { useActionState } from "react";
import { entrar } from "./acoes";

export function FormEntrar() {
  const [estado, acao, pendente] = useActionState(entrar, {});
  const geral = estado.erros?.geral;
  return (
    <form action={acao}>
      {geral && <p id="geral-erro" className="erro" role="alert">{geral}</p>}
      <p>
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" className="campo" required autoComplete="email"
          aria-describedby={geral ? "geral-erro" : undefined} />
      </p>
      <p>
        <label htmlFor="senha">Senha</label>
        <input id="senha" name="senha" type="password" className="campo" required autoComplete="current-password"
          aria-describedby={geral ? "geral-erro" : undefined} />
      </p>
      <button className="botao" disabled={pendente}>{pendente ? "Entrando..." : "Entrar"}</button>
    </form>
  );
}

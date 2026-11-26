"use client";
import { useActionState } from "react";
import { aceitarConvite } from "./acoes";

export function FormAceitar({ token }: { token: string }) {
  const [estado, acao, pendente] = useActionState(aceitarConvite, {});
  return (
    <form action={acao}>
      {estado.erros?.geral && <p className="erro" role="alert">{estado.erros.geral}</p>}
      <input type="hidden" name="token" value={token} />
      <button className="botao" disabled={pendente}>{pendente ? "Aceitando..." : "Aceitar convite"}</button>
    </form>
  );
}

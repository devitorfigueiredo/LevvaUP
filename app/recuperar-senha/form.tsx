"use client";
import { useActionState } from "react";
import { recuperar } from "./acoes";

export function FormRecuperar() {
  const [estado, acao, pendente] = useActionState(recuperar, {});
  const e = estado.erros ?? {};
  if (estado.ok)
    return <p role="status" className="cartao">Se o e-mail estiver cadastrado, enviamos um link para criar uma nova senha.</p>;
  return (
    <form action={acao} noValidate>
      {e.geral && <p className="erro" role="alert">{e.geral}</p>}
      <p>
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" className="campo" required autoComplete="email"
          aria-invalid={!!e.email} aria-describedby={e.email ? "email-erro" : undefined} />
        {e.email && <span id="email-erro" className="erro" role="alert">{e.email}</span>}
      </p>
      <button className="botao" disabled={pendente}>{pendente ? "Enviando..." : "Enviar link"}</button>
    </form>
  );
}

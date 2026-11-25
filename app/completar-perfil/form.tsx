"use client";
import { useActionState } from "react";
import { completarPerfil } from "./acoes";

export function FormCompletarPerfil({ nome }: { nome: string }) {
  const [estado, acao, pendente] = useActionState(completarPerfil, {});
  const e = estado.erros ?? {};
  const v = estado.valores ?? {};
  const campo = (id: string, rotulo: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <p>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} name={id} className="campo" required aria-invalid={!!e[id]}
        aria-describedby={e[id] ? `${id}-erro` : undefined} {...props} />
      {e[id] && <span id={`${id}-erro`} className="erro" role="alert">{e[id]}</span>}
    </p>
  );
  return (
    <form action={acao} noValidate>
      {e.geral && <p className="erro" role="alert">{e.geral}</p>}
      {campo("nome", "Nome", { autoComplete: "name", maxLength: 120, defaultValue: v.nome ?? nome })}
      {campo("nascimento", "Data de nascimento", { type: "date", defaultValue: v.nascimento })}
      <p>
        <input id="aceite" name="aceite" type="checkbox" aria-invalid={!!e.aceite}
          aria-describedby={e.aceite ? "aceite-erro" : undefined} />{" "}
        <label htmlFor="aceite">
          Li e aceito os <a href="/termos">Termos</a> e a <a href="/privacidade">Política de Privacidade</a>
        </label>
        {e.aceite && <span id="aceite-erro" className="erro" role="alert"> {e.aceite}</span>}
      </p>
      <button className="botao" disabled={pendente}>{pendente ? "Salvando..." : "Continuar"}</button>
    </form>
  );
}

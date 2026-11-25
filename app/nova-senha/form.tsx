"use client";
import { useActionState } from "react";
import { novaSenha } from "./acoes";

export function FormNovaSenha() {
  const [estado, acao, pendente] = useActionState(novaSenha, {});
  const e = estado.erros ?? {};
  return (
    <form action={acao} noValidate>
      {e.geral && <p className="erro" role="alert">{e.geral}</p>}
      <p>
        <label htmlFor="senha">Nova senha</label>
        <input id="senha" name="senha" type="password" className="campo" required autoComplete="new-password"
          aria-invalid={!!e.senha} aria-describedby={e.senha ? "senha-erro senha-dica" : "senha-dica"} />
        <span id="senha-dica">Mínimo de 8 caracteres, com maiúscula, minúscula e caractere especial.</span>
        {e.senha && <span id="senha-erro" className="erro" role="alert"> {e.senha}</span>}
      </p>
      <button className="botao" disabled={pendente}>{pendente ? "Salvando..." : "Salvar nova senha"}</button>
    </form>
  );
}

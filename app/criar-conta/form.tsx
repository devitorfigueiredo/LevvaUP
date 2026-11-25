"use client";
import { useActionState, useState } from "react";
import { errosSenha } from "@/lib/senha";
import { criarConta } from "./acoes";

const REGRAS = ["Mínimo de 8 caracteres", "Pelo menos 1 letra maiúscula", "Pelo menos 1 letra minúscula", "Pelo menos 1 caractere especial"];

const mascara = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
};

export function FormCadastro() {
  const [estado, acao, pendente] = useActionState(criarConta, {});
  const [cpf, setCpf] = useState(""); // controlado só para a máscara; o React 19 zera o form após a action, então não volta preenchido
  const [senha, setSenha] = useState("");
  const e = estado.erros ?? {};
  const faltam = errosSenha(senha);

  if (estado.ok)
    return <p role="status" className="cartao">Confira seu e-mail: enviamos um link para confirmar a conta.</p>;

  const v = estado.valores ?? {};
  const campo = (id: string, rotulo: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <p>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} name={id} className="campo" required defaultValue={v[id]} aria-invalid={!!e[id]}
        aria-describedby={e[id] ? `${id}-erro` : undefined} {...props} />
      {e[id] && <span id={`${id}-erro`} className="erro" role="alert">{e[id]}</span>}
    </p>
  );

  return (
    <form action={(f) => { setCpf(""); acao(f); }} noValidate>
      {e.geral && <p className="erro" role="alert">{e.geral}</p>}
      {campo("nome", "Nome", { autoComplete: "name", maxLength: 120 })}
      {campo("email", "E-mail", { type: "email", autoComplete: "email" })}
      {campo("cpf", "CPF", {
        inputMode: "numeric", autoComplete: "off", value: cpf, onChange: (ev) => setCpf(mascara(ev.target.value)),
      })}
      {campo("nascimento", "Data de nascimento", { type: "date" })}
      {campo("senha", "Senha", {
        type: "password", autoComplete: "new-password", value: senha, onChange: (ev) => setSenha(ev.target.value),
        "aria-describedby": e.senha ? "senha-erro senha-regras" : "senha-regras",
      })}
      <ul id="senha-regras" aria-live="polite">
        {REGRAS.map((r) => <li key={r}>{faltam.includes(r) ? "○" : "✓"} {r}</li>)}
      </ul>
      <p>
        <input id="aceite" name="aceite" type="checkbox" aria-invalid={!!e.aceite}
          aria-describedby={e.aceite ? "aceite-erro" : undefined} />{" "}
        <label htmlFor="aceite">
          Li e aceito os <a href="/termos">Termos</a> e a <a href="/privacidade">Política de Privacidade</a>
        </label>
        {e.aceite && <span id="aceite-erro" className="erro" role="alert"> {e.aceite}</span>}
      </p>
      <button className="botao" disabled={pendente}>{pendente ? "Criando..." : "Criar conta"}</button>
    </form>
  );
}

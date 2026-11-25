"use client";
import { useActionState } from "react";
import { OBJETIVOS, type Perfil } from "@/lib/perfil";
import { salvarPerfil } from "./acoes";

export function FormPerfil({ p }: { p: Pick<Perfil, "nome" | "altura_cm" | "peso_kg" | "objetivo"> }) {
  const [estado, acao, pendente] = useActionState(salvarPerfil, {});
  const e = estado.erros ?? {};
  const v: Record<string, string> = estado.valores ?? {
    nome: p.nome, altura: p.altura_cm?.toString() ?? "", peso: p.peso_kg?.toString().replace(".", ",") ?? "", objetivo: p.objetivo ?? "",
  };
  const campo = (id: string, rotulo: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <p>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} name={id} className="campo" aria-invalid={!!e[id]} defaultValue={v[id]}
        aria-describedby={e[id] ? `${id}-erro` : undefined} {...props} />
      {e[id] && <span id={`${id}-erro`} className="erro" role="alert">{e[id]}</span>}
    </p>
  );
  return (
    <form action={acao} noValidate>
      {e.geral && <p className="erro" role="alert">{e.geral}</p>}
      {estado.ok && <p role="status">Perfil salvo.</p>}
      {campo("nome", "Nome", { autoComplete: "name", required: true, maxLength: 120 })}
      {campo("altura", "Altura (cm), opcional", { inputMode: "numeric" })}
      {campo("peso", "Peso (kg), opcional", { inputMode: "decimal" })}
      <p>
        <label htmlFor="objetivo">Objetivo</label>
        <select id="objetivo" name="objetivo" className="campo" defaultValue={v.objetivo} aria-invalid={!!e.objetivo}
          aria-describedby={e.objetivo ? "objetivo-erro" : undefined}>
          <option value="">Escolha...</option>
          {Object.entries(OBJETIVOS).map(([k, r]) => <option key={k} value={k}>{r}</option>)}
        </select>
        {e.objetivo && <span id="objetivo-erro" className="erro" role="alert">{e.objetivo}</span>}
      </p>
      <button className="botao" disabled={pendente}>{pendente ? "Salvando..." : "Salvar"}</button>
    </form>
  );
}

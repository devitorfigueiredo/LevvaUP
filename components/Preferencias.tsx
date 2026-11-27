"use client";
import { useEffect, useState } from "react";

const TEMAS = [["sistema", "Sistema"], ["claro", "Claro"], ["escuro", "Escuro"]] as const;
const LETRAS = [["100", "Normal"], ["112", "Grande"], ["125", "Maior"]] as const;
const CURTO: Record<string, string> = { sistema: "Auto", claro: "Claro", escuro: "Escuro", "100": "A", "112": "A+", "125": "A++" };
const EVENTO = "levvaup:pref";

// O estado vem do <html> (já ajustado pelo script do <head>), então vários controles na tela ficam em sincronia.
function lerDoHtml() {
  const r = document.documentElement;
  return { tema: r.dataset.tema ?? "sistema", letra: r.style.getPropertyValue("--escala") || "100" };
}

function Grupo({ nome, legenda, opcoes, valor, aoMudar, compacto }: {
  nome: string; legenda: string; opcoes: readonly (readonly [string, string])[]; valor: string; aoMudar: (v: string) => void; compacto?: boolean;
}) {
  return (
    <fieldset className={`opcoes${compacto ? " compacto" : ""}`}>
      <legend>{legenda}</legend>
      {opcoes.map(([v, rotulo]) => (
        <label key={v}>
          <input type="radio" name={nome} value={v} checked={valor === v} onChange={() => aoMudar(v)} aria-label={compacto ? rotulo : undefined} />
          <span aria-hidden={compacto ? true : undefined}>{compacto ? CURTO[v] : rotulo}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function Preferencias({ compacto, id = "pref" }: { compacto?: boolean; id?: string }) {
  const [tema, setTema] = useState("sistema");
  const [letra, setLetra] = useState("100");

  useEffect(() => {
    const sync = () => { const p = lerDoHtml(); setTema(p.tema); setLetra(p.letra); };
    sync();
    window.addEventListener(EVENTO, sync);
    return () => window.removeEventListener(EVENTO, sync);
  }, []);

  function mudar(chave: "tema" | "letra", valor: string) {
    const r = document.documentElement;
    if (chave === "tema") r.dataset.tema = valor; else r.style.setProperty("--escala", valor);
    try { localStorage.setItem(`levvaup:${chave}`, valor); } catch { /* sem armazenamento: vale só nesta visita */ }
    window.dispatchEvent(new Event(EVENTO));
  }

  return (
    <div>
      <Grupo nome={`${id}-tema`} legenda="Tema" opcoes={TEMAS} valor={tema} aoMudar={(v) => mudar("tema", v)} compacto={compacto} />
      <Grupo nome={`${id}-letra`} legenda="Tamanho da letra" opcoes={LETRAS} valor={letra} aoMudar={(v) => mudar("letra", v)} compacto={compacto} />
    </div>
  );
}

"use client";
import { useEffect, useState } from "react";

// Cronômetro de intervalo: conta regressiva a partir do descanso do exercício.
export function Cronometro({ segundos }: { segundos: number }) {
  const [resta, setResta] = useState<number | null>(null);
  useEffect(() => {
    if (resta === null || resta <= 0) return;
    const t = setTimeout(() => setResta(resta - 1), 1000);
    return () => clearTimeout(t);
  }, [resta]);
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  return (
    <span className="linha-acoes">
      <button type="button" className="botao-texto" onClick={() => setResta(segundos)}>Descanso {fmt(segundos)}</button>
      {resta !== null && <span role="timer" aria-live={resta === 0 ? "assertive" : "off"}>{resta > 0 ? fmt(resta) : "Pode seguir!"}</span>}
    </span>
  );
}

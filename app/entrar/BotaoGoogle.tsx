"use client";
import { useState } from "react";
import { clienteNavegador } from "@/lib/supabase/navegador";

export function BotaoGoogle() {
  const [erro, setErro] = useState("");
  async function entrar() {
    setErro("");
    const base = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { error } = await clienteNavegador().auth.signInWithOAuth({
      provider: "google", options: { redirectTo: `${base}/auth/callback?proximo=/hoje` },
    });
    if (error) setErro("Não foi possível entrar com o Google.");
  }
  return (
    <p>
      <button type="button" className="botao botao-sec" onClick={entrar}>Entrar com Google</button>
      {erro && <span className="erro" role="alert"> {erro}</span>}
    </p>
  );
}

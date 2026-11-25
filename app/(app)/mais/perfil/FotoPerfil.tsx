"use client";
import { useState } from "react";
import { fotoAceita, reduzirFoto } from "@/lib/foto";
import { clienteNavegador } from "@/lib/supabase/navegador";
import { registrarFoto } from "./acoes";

export function FotoPerfil({ uid, nome, urlInicial }: { uid: string; nome: string; urlInicial: string | null }) {
  const [url, setUrl] = useState(urlInicial);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function trocar(e: React.ChangeEvent<HTMLInputElement>) {
    const arq = e.target.files?.[0];
    e.target.value = "";
    if (!arq) return;
    const msg = fotoAceita(arq);
    if (msg) return setErro(msg);
    setErro("");
    setEnviando(true);
    let blob: Blob;
    try {
      blob = await reduzirFoto(arq);
    } catch {
      setErro("Não foi possível processar esta imagem. Tente outra foto em JPG ou PNG.");
      setEnviando(false);
      return;
    }
    let enviou = false;
    try {
      const supabase = clienteNavegador();
      const caminho = `${uid}/avatar.webp`;
      const { error } = await supabase.storage.from("avatars").upload(caminho, blob, { upsert: true, contentType: "image/webp" });
      if (error) {
        setErro("Não foi possível enviar a foto. A foto anterior foi mantida.");
        return;
      }
      enviou = true;
      if (!(await registrarFoto())) {
        setErro("A foto foi enviada, mas não conseguimos salvar no perfil. Tente de novo.");
        return;
      }
      const { data } = await supabase.storage.from("avatars").createSignedUrl(caminho, 3600);
      if (data) setUrl(`${data.signedUrl}${data.signedUrl.includes("?") ? "&" : "?"}v=${Date.now()}`);
    } catch {
      setErro(enviou ? "A foto foi enviada, mas não conseguimos salvar no perfil. Tente de novo." : "Não foi possível enviar a foto. A foto anterior foi mantida.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 16 }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Sua foto" width={80} height={80} style={{ borderRadius: "50%", objectFit: "cover" }} />
      ) : (
        <span aria-hidden="true" style={{ width: 80, height: 80, borderRadius: "50%", background: "var(--cor-primaria)", color: "var(--cor-fundo)", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 32 }}>
          {(nome.trim()[0] ?? "?").toUpperCase()}
        </span>
      )}
      <div>
        <label className="botao botao-sec" style={{ cursor: "pointer", position: "relative" }}>
          {enviando ? "Enviando..." : "Trocar foto"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={trocar} disabled={enviando}
            style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} aria-describedby={erro ? "foto-erro" : undefined} />
        </label>
        {erro && <p id="foto-erro" className="erro" role="alert">{erro}</p>}
      </div>
    </div>
  );
}

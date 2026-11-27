"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { clienteNavegador } from "@/lib/supabase/navegador";

const MAX_LADO = 2000;
const MAX_VIDEO = 5 * 1024 * 1024;
const VIDEOS: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };

// Redimensiona (máx. 2000 px no maior lado) e converte para WebP qualidade 0.85, no navegador.
async function paraWebp(arquivo: File): Promise<Blob> {
  const img = await createImageBitmap(arquivo);
  const k = Math.min(1, MAX_LADO / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.85));
  if (!blob || blob.type !== "image/webp") throw new Error("Este navegador não converte para WebP.");
  return blob;
}

export function EnviarMidia({ categorias }: { categorias: { id: string; slug: string; nome: string }[] }) {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const arquivo = f.get("arquivo") as File | null;
    const texto = (k: string) => String(f.get(k) ?? "").trim() || null;
    const alt = texto("descricao_alt");
    const cat = categorias.find((c) => c.id === f.get("categoria_id"));
    setErro(""); setOk("");
    if (!arquivo || !arquivo.size) return setErro("Escolha um arquivo.");
    if (!alt) return setErro("A descrição alternativa é obrigatória.");
    if (!cat) return setErro("Escolha a categoria.");
    const video = VIDEOS[arquivo.type];
    if (!video && !/^image\/(jpeg|png|webp|avif)$/.test(arquivo.type)) return setErro("Use imagem JPG, PNG, WebP ou AVIF, ou vídeo MP4/WebM.");
    if (video && arquivo.size > MAX_VIDEO) return setErro("O vídeo passa de 5 MB.");
    setEnviando(true);
    const supabase = clienteNavegador();
    let caminho = "";
    try {
      const corpo: Blob = video ? arquivo : await paraWebp(arquivo);
      caminho = `${cat.slug}/${crypto.randomUUID()}.${video ?? "webp"}`;
      const up = await supabase.storage.from("conteudo").upload(caminho, corpo, { contentType: video ? arquivo.type : "image/webp", upsert: false });
      if (up.error) throw new Error(`Envio falhou: ${up.error.message}`);
      const ins = await supabase.from("midias").insert({
        tipo: video ? "video" : "imagem", caminho, descricao_alt: alt, origem: texto("origem"), licenca: texto("licenca"),
        credito: texto("credito"), categoria_id: cat.id, status: f.get("status") === "revisao" ? "revisao" : "rascunho",
      });
      if (ins.error) {
        await supabase.storage.from("conteudo").remove([caminho]); // não deixa arquivo órfão
        throw new Error(`Não foi possível registrar a mídia: ${ins.error.message}`);
      }
      form.reset();
      setOk("Mídia enviada.");
      router.refresh();
    } catch (x) {
      setErro((x as Error).message || "Não foi possível enviar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="admin-form">
      {erro && <p className="erro" role="alert">{erro}</p>}
      {ok && <p role="status">{ok}</p>}
      <div className="campo-grupo">
        <label htmlFor="arquivo">Arquivo (imagem ou vídeo MP4/WebM até 5 MB)</label>
        <input id="arquivo" name="arquivo" type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" className="campo" />
        <span className="ajuda">Imagens são reduzidas para no máximo 2000 px e convertidas para WebP aqui no navegador.</span>
      </div>
      <div className="campo-grupo">
        <label htmlFor="descricao_alt">Descrição alternativa *</label>
        <input id="descricao_alt" name="descricao_alt" className="campo" maxLength={300} />
      </div>
      <div className="campo-grupo">
        <label htmlFor="categoria_id">Categoria *</label>
        <select id="categoria_id" name="categoria_id" className="campo" defaultValue="">
          <option value="">Escolha…</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </div>
      <div className="campo-grupo"><label htmlFor="origem">Origem</label><input id="origem" name="origem" className="campo" maxLength={300} /></div>
      <div className="campo-grupo"><label htmlFor="licenca">Licença</label><input id="licenca" name="licenca" className="campo" maxLength={200} /></div>
      <div className="campo-grupo"><label htmlFor="credito">Crédito</label><input id="credito" name="credito" className="campo" maxLength={200} /></div>
      <div className="campo-grupo">
        <label htmlFor="status">Status de revisão</label>
        <select id="status" name="status" className="campo" defaultValue="rascunho">
          <option value="rascunho">Rascunho</option>
          <option value="revisao">Enviar para revisão</option>
        </select>
        <span className="ajuda">Para publicar, abra a mídia depois de enviada.</span>
      </div>
      <button className="botao" disabled={enviando}>{enviando ? "Enviando..." : "Enviar mídia"}</button>
    </form>
  );
}

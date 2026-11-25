const TIPOS = ["image/jpeg", "image/png", "image/webp"];
const MAX = 10 * 1024 * 1024;

export function fotoAceita(f: { type: string; size: number }): string | null {
  if (!TIPOS.includes(f.type)) return "Formato não suportado. Use JPG, PNG ou WebP.";
  if (f.size > MAX) return "A foto deve ter até 10 MB.";
  return null;
}

// Lado maior 512px, WebP 0.85 (o bucket só aceita image/webp, até 2 MB). Só no navegador.
export async function reduzirFoto(f: File): Promise<Blob> {
  const img = await createImageBitmap(f, { imageOrientation: "from-image" });
  const k = Math.min(1, 512 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.85));
  if (!blob || blob.type !== "image/webp") throw new Error("Este navegador não gera WebP.");
  return blob;
}

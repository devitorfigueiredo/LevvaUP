// URL pública do site (atrás de proxy, req.url pode vir com host interno)
export function baseDoSite(reqUrl: string): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || new URL(reqUrl).origin).replace(/\/+$/, "");
}

// Medido na Hostinger (2026-12-01): o proxy sobrescreve x-real-ip com o IP verdadeiro, mas mantém valores
// forjados no início do x-forwarded-for. Por isso: x-real-ip, ou o ÚLTIMO valor do x-forwarded-for (o que o proxy acrescentou).
export function ipDaRequisicao(h: Headers): string {
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "desconhecido";
}

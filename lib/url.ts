// URL pública do site (atrás de proxy, req.url pode vir com host interno)
export function baseDoSite(reqUrl: string): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || new URL(reqUrl).origin).replace(/\/+$/, "");
}

export function ipDaRequisicao(h: Headers): string {
  return h.get("x-forwarded-for")?.split(",")[0].trim() || "desconhecido";
}

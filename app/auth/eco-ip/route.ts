// TEMPORÁRIO: mede quais cabeçalhos de IP o proxy da Hostinger preenche. Remover depois do teste.
export const dynamic = "force-dynamic";
const NOMES = ["x-forwarded-for", "x-real-ip", "cf-connecting-ip", "true-client-ip", "x-client-ip", "forwarded", "x-forwarded-proto", "via", "cdn-loop"];
export function GET(req: Request) {
  return Response.json(Object.fromEntries(NOMES.map((n) => [n, req.headers.get(n)])), { headers: { "Cache-Control": "no-store" } });
}

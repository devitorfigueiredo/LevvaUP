import { NextResponse, type NextRequest } from "next/server";
import { consultaDe, exportarCsv, lerParametros, paraExportacao, porSlug } from "@/lib/painel";
import { clienteServidor } from "@/lib/supabase/servidor";
import { mapasRef } from "../../dados";

const LOTE = 1000;
const MAXIMO = 20000;

// Exporta todas as linhas (respeitando os filtros da lista, sem paginar). A RLS decide o que o usuário vê.
export async function GET(req: NextRequest, { params }: { params: Promise<{ entidade: string }> }) {
  const { entidade } = await params;
  const cfg = porSlug(entidade);
  if (!cfg) return new NextResponse("Não encontrado", { status: 404 });
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Entre para exportar", { status: 401 });

  const sp = req.nextUrl.searchParams;
  const c = consultaDe(cfg, lerParametros(Object.fromEntries(sp)));
  const mapas = await mapasRef(supabase, cfg.tipoCategoria);
  if ("erro" in mapas) return new NextResponse(mapas.erro, { status: 500 });

  const linhas: Record<string, unknown>[] = [];
  for (let de = 0; de < MAXIMO; de += LOTE) {
    let q = supabase.from(cfg.tabela).select("*");
    if (c.ilike) q = q.ilike(c.ilike[0], c.ilike[1]);
    for (const [col, v] of c.eq) q = q.eq(col, v);
    if (c.or) q = q.or(c.or);
    const { data, error } = await q.order(c.ordem.col, { ascending: c.ordem.asc }).order("id").range(de, de + LOTE - 1);
    if (error) return new NextResponse(`Não foi possível exportar: ${error.message}`, { status: 500 });
    linhas.push(...data);
    if (data.length < LOTE) break;
  }
  const saida = linhas.map((l) => paraExportacao(cfg, l, mapas.exp));
  const json = sp.get("formato") === "json";
  const corpo = json ? JSON.stringify(saida, null, 2) : exportarCsv(cfg, saida);
  return new NextResponse(corpo, {
    headers: {
      "Content-Type": json ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${cfg.slug}.${json ? "json" : "csv"}"`,
      "Cache-Control": "no-store",
    },
  });
}

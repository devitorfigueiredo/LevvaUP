import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EstadoVazio } from "@/components/EstadoVazio";
import { STATUS } from "@/lib/conteudo";
import {
  POR_PAGINA, ROTULO_STATUS, consultaDe, faltando, lerParametros, paraQuery, porSlug, rotuloColuna,
} from "@/lib/painel";
import { clienteServidor } from "@/lib/supabase/servidor";
import { opcoesFk, rotulosFk } from "../dados";
import { FormImportar } from "../form";

export const metadata = { title: "Lista" };

type SP = Record<string, string | string[] | undefined>;

export default async function Page({ params, searchParams }: { params: Promise<{ entidade: string }>; searchParams: Promise<SP> }) {
  const { entidade } = await params;
  const cfg = porSlug(entidade);
  if (!cfg) notFound();
  if (cfg.slug === "midias") redirect("/admin/midias");
  const p = lerParametros(await searchParams);
  const c = consultaDe(cfg, p);
  const supabase = await clienteServidor();

  let q = supabase.from(cfg.tabela).select("*", { count: "exact" });
  if (c.ilike) q = q.ilike(c.ilike[0], c.ilike[1]);
  for (const [col, v] of c.eq) q = q.eq(col, v);
  if (c.or) q = q.or(c.or);
  const { data, count, error } = await q.order(c.ordem.col, { ascending: c.ordem.asc }).range(c.de, c.ate);
  const linhas = (data ?? []) as Record<string, unknown>[];
  const rotulos = error ? {} : await rotulosFk(supabase, cfg, linhas);
  const categorias = cfg.tipoCategoria
    ? await opcoesFk(supabase, { col: "categoria_id", rotulo: "", tipo: "fk", fk: { tabela: "categorias", rotulo: "nome", tipoCategoria: cfg.tipoCategoria } })
    : [];
  const paginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA));
  const href = (extra: Partial<typeof p>) => `/admin/${cfg.slug}?${paraQuery({ ...p, ...extra })}`;
  const exportar = (f: string) => {
    const u = new URLSearchParams(paraQuery({ ...p, pagina: 1 }));
    u.set("formato", f);
    return `/admin/exportar/${cfg.slug}?${u}`;
  };
  const filtrado = !!(p.q || p.categoria || p.status || p.incompleto);

  return (
    <main>
      <h1>{cfg.titulo}</h1>
      <div className="admin-acoes">
        {cfg.criar && <Link href={`/admin/${cfg.slug}/novo`} className="botao">Novo {cfg.tituloUm}</Link>}
        <a href={exportar("csv")} className="botao-sec">Exportar CSV{filtrado ? " (filtrado)" : ""}</a>
        <a href={exportar("json")} className="botao-sec">Exportar JSON{filtrado ? " (filtrado)" : ""}</a>
        {cfg.obrigatorios.length > 0 && (
          <Link href={href({ incompleto: !p.incompleto, pagina: 1 })} className="botao-sec">
            {p.incompleto ? "Ver todos" : "Ver incompletos"}
          </Link>
        )}
      </div>

      <form method="get" className="admin-filtros" role="search">
        {cfg.busca && (
          <div>
            <label htmlFor="q">Buscar</label>
            <input id="q" name="q" className="campo" defaultValue={p.q} />
          </div>
        )}
        {categorias.length > 0 && (
          <div>
            <label htmlFor="categoria">Categoria</label>
            <select id="categoria" name="categoria" className="campo" defaultValue={p.categoria}>
              <option value="">Todas</option>
              {categorias.map((o) => <option key={o.id} value={o.id}>{o.rotulo}</option>)}
            </select>
          </div>
        )}
        {cfg.status && (
          <div>
            <label htmlFor="status">Status</label>
            <select id="status" name="status" className="campo" defaultValue={p.status}>
              <option value="">Todos</option>
              {STATUS.map((s) => <option key={s} value={s}>{ROTULO_STATUS[s]}</option>)}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="ordem">Ordenar por</label>
          <select id="ordem" name="ordem" className="campo" defaultValue={p.ordem}>
            <option value="atualizado">Mais recentes</option>
            <option value="nome">Nome</option>
          </select>
        </div>
        {cfg.obrigatorios.length > 0 && (
          <p style={{ margin: 0 }}>
            <input type="checkbox" id="incompleto" name="incompleto" value="1" defaultChecked={p.incompleto} />{" "}
            <label htmlFor="incompleto">Só incompletos</label>
          </p>
        )}
        <button className="botao">Filtrar</button>
        {filtrado && <Link href={`/admin/${cfg.slug}`} className="botao-sec">Limpar</Link>}
      </form>

      {error ? (
        <p className="erro" role="alert">Não foi possível carregar a lista: {error.message}</p>
      ) : linhas.length === 0 ? (
        <EstadoVazio icone="biblioteca" titulo={filtrado ? "Nada encontrado" : `Nenhum ${cfg.tituloUm} ainda`}
          texto={filtrado ? "Tente limpar os filtros." : cfg.criar ? "Crie um ou importe um arquivo CSV ou JSON." : undefined} />
      ) : (
        <>
          <p role="status">{count} {count === 1 ? "registro" : "registros"} · página {p.pagina} de {paginas}</p>
          <div className="admin-rolagem">
            <table className="admin-tabela">
              <thead>
                <tr>
                  {cfg.colunas.map((col) => <th key={col} scope="col">{rotuloColuna(cfg, col)}</th>)}
                  {cfg.obrigatorios.length > 0 && <th scope="col">Falta</th>}
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => {
                  const falta = faltando(cfg, l);
                  return (
                    <tr key={String(l.id)}>
                      {cfg.colunas.map((col, j) => (
                        <td key={col}>{celula(cfg.slug, cfg.editar && j === 0, l, col, rotulos)}</td>
                      ))}
                      {cfg.obrigatorios.length > 0 && <td>{falta.length ? falta.join(", ") : "—"}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <nav aria-label="Páginas" className="admin-acoes" style={{ marginTop: 16 }}>
            {p.pagina > 1 && <Link href={href({ pagina: p.pagina - 1 })} className="botao-sec">Anterior</Link>}
            {p.pagina < paginas && <Link href={href({ pagina: p.pagina + 1 })} className="botao-sec">Próxima</Link>}
          </nav>
        </>
      )}

      <section className="cartao">
        <h2>Importar</h2>
        <FormImportar slug={cfg.slug} />
      </section>
    </main>
  );
}

function celula(slug: string, link: boolean, l: Record<string, unknown>, col: string, rotulos: Record<string, Map<string, string>>) {
  const v = l[col];
  let texto: React.ReactNode;
  if (col === "status") texto = <span className={`admin-selo ${v}`}>{ROTULO_STATUS[v as keyof typeof ROTULO_STATUS] ?? String(v)}</span>;
  else if (col === "atualizado_em") texto = typeof v === "string" ? new Date(v).toLocaleDateString("pt-BR") : "—";
  else if (rotulos[col]) texto = rotulos[col].get(v as string) ?? "—";
  else texto = v === null || v === undefined || v === "" ? "—" : String(v);
  return link ? <Link href={`/admin/${slug}/${l.id}`}>{texto}</Link> : texto;
}

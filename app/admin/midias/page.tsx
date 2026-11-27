import Link from "next/link";
import { EstadoVazio } from "@/components/EstadoVazio";
import { STATUS } from "@/lib/conteudo";
import { AVISO_MIDIA, ROTULO_STATUS, lerParametros, paraQuery, POR_PAGINA } from "@/lib/painel";
import { clienteServidor } from "@/lib/supabase/servidor";
import { criarCategoriasMidia } from "../acoes";
import { FormImportar } from "../form";
import { EnviarMidia } from "./enviar";

export const metadata = { title: "Mídia" };

type SP = Record<string, string | string[] | undefined>;

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const p = lerParametros(sp);
  const erro = Array.isArray(sp.erro) ? sp.erro[0] : sp.erro;
  const supabase = await clienteServidor();
  const cats = await supabase.from("categorias").select("id, slug, nome").eq("tipo", "midia").order("ordem");
  const categorias = cats.data ?? [];

  let q = supabase.from("midias").select("id, tipo, caminho, descricao_alt, status, categoria_id", { count: "exact" });
  if (p.categoria) q = q.eq("categoria_id", p.categoria);
  if (p.status) q = q.eq("status", p.status);
  if (p.q) q = q.ilike("descricao_alt", `%${p.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  const de = (p.pagina - 1) * POR_PAGINA;
  const { data, count, error } = await q.order("atualizado_em", { ascending: false }).range(de, de + POR_PAGINA - 1);
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/conteudo/`;
  const paginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA));
  const href = (pagina: number) => `/admin/midias?${paraQuery({ ...p, pagina })}`;
  const exportar = (f: string) => `/admin/exportar/midias?${new URLSearchParams({ formato: f })}`;
  const nomeCat = new Map(categorias.map((c) => [c.id, c.nome]));

  return (
    <main>
      <h1>Mídia</h1>
      <p className="admin-aviso" role="note">{AVISO_MIDIA}</p>
      {erro && <p className="erro" role="alert">{erro}</p>}

      <section className="cartao">
        <h2>Enviar</h2>
        {cats.error ? (
          <p className="erro" role="alert">Não foi possível ler as categorias: {cats.error.message}</p>
        ) : categorias.length === 0 ? (
          <form action={criarCategoriasMidia}>
            <p>Ainda não há categorias de mídia (Alimentos, Receitas, Exercícios, Anatomia, Mobilidade, Sono, Suplementos, Identidade visual).</p>
            <button className="botao">Criar categorias de mídia</button>
          </form>
        ) : (
          <EnviarMidia categorias={categorias} />
        )}
      </section>

      <form method="get" className="admin-filtros" role="search">
        <div><label htmlFor="q">Buscar na descrição</label><input id="q" name="q" className="campo" defaultValue={p.q} /></div>
        <div>
          <label htmlFor="categoria">Categoria</label>
          <select id="categoria" name="categoria" className="campo" defaultValue={p.categoria}>
            <option value="">Todas</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="status">Status</label>
          <select id="status" name="status" className="campo" defaultValue={p.status}>
            <option value="">Todos</option>
            {STATUS.map((s) => <option key={s} value={s}>{ROTULO_STATUS[s]}</option>)}
          </select>
        </div>
        <button className="botao">Filtrar</button>
      </form>

      {error ? (
        <p className="erro" role="alert">Não foi possível carregar a mídia: {error.message}</p>
      ) : !data?.length ? (
        <EstadoVazio icone="foto" titulo="Nenhuma mídia" texto="Envie a primeira imagem ou vídeo acima." />
      ) : (
        <>
          <p role="status">{count} {count === 1 ? "arquivo" : "arquivos"} · página {p.pagina} de {paginas}</p>
          <ul className="admin-grade">
            {data.map((m) => (
              <li key={m.id}>
                <Link href={`/admin/midias/${m.id}`} aria-label={`Abrir: ${m.descricao_alt}`}>
                  {m.tipo === "video"
                    ? <video src={base + m.caminho} muted preload="metadata" />
                    // eslint-disable-next-line @next/next/no-img-element
                    : <img src={base + m.caminho} alt={m.descricao_alt} loading="lazy" />}
                </Link>
                <p className="card-apoio">
                  {m.descricao_alt}<br />
                  {nomeCat.get(m.categoria_id as string) ?? "Sem categoria"} · <span className={`admin-selo ${m.status}`}>{ROTULO_STATUS[m.status as keyof typeof ROTULO_STATUS]}</span>
                </p>
              </li>
            ))}
          </ul>
          <nav aria-label="Páginas" className="admin-acoes">
            {p.pagina > 1 && <Link href={href(p.pagina - 1)} className="botao-sec">Anterior</Link>}
            {p.pagina < paginas && <Link href={href(p.pagina + 1)} className="botao-sec">Próxima</Link>}
            <a href={exportar("csv")} className="botao-sec">Exportar CSV</a>
            <a href={exportar("json")} className="botao-sec">Exportar JSON</a>
          </nav>
        </>
      )}
      <section className="cartao"><h2>Importar metadados</h2><FormImportar slug="midias" /></section>
    </main>
  );
}

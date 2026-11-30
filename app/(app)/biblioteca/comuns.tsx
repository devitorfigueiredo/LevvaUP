import Link from "next/link";
import { EstadoVazio } from "@/components/EstadoVazio";
import { Icone, type NomeIcone } from "@/components/Icone";
import { POR_PAGINA, VAZIO_BIBLIOTECA } from "@/lib/biblioteca";
import type { clienteServidor } from "@/lib/supabase/servidor";

export type Supabase = Awaited<ReturnType<typeof clienteServidor>>;
export type Midia = { caminho: string; descricao_alt: string; tipo: string } | null;

export function urlMidia(supabase: Supabase, m: Midia): string | null {
  return m ? supabase.storage.from("conteudo").getPublicUrl(m.caminho).data.publicUrl : null;
}

export function Foto({ url, alt, icone }: { url: string | null; alt: string; icone: NomeIcone }) {
  if (!url) {
    return (
      <div className="foto foto-pendente" role="img" aria-label="Imagem pendente">
        <Icone nome="foto" tamanho={32} /><span>Imagem pendente</span>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="foto" src={url} alt={alt} loading="lazy" data-icone={icone} />;
}

export type Opcao = { valor: string; rotulo: string };
export type Filtro = { nome: string; rotulo: string; opcoes: Opcao[]; atual: string };

// Formulário GET: o estado fica na URL (compartilhável, sem JS).
export function BuscaFiltros({ q, filtros, rotuloBusca }: { q: string; filtros: Filtro[]; rotuloBusca: string }) {
  return (
    <form method="get" className="biblioteca-filtros" role="search">
      <div className="campo-grupo">
        <label htmlFor="q">{rotuloBusca}</label>
        <input id="q" name="q" type="search" className="campo" defaultValue={q} maxLength={80} />
      </div>
      {filtros.map((f) => (
        <div key={f.nome} className="campo-grupo">
          <label htmlFor={f.nome}>{f.rotulo}</label>
          <select id={f.nome} name={f.nome} className="campo" defaultValue={f.atual}>
            <option value="">Todos</option>
            {f.opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
          </select>
        </div>
      ))}
      <button className="botao"><Icone nome="busca" tamanho={20} />Buscar</button>
    </form>
  );
}

export function Paginacao({ base, params, pagina, total }: {
  base: string; params: Record<string, string>; pagina: number; total: number;
}) {
  const ultima = Math.max(1, Math.ceil(total / POR_PAGINA));
  const href = (p: number) => {
    const s = new URLSearchParams({ ...params, pagina: String(p) });
    return `${base}?${s}`;
  };
  return (
    <nav className="paginacao" aria-label="Páginas">
      {pagina > 1 ? <Link className="botao-sec" href={href(pagina - 1)}>Anterior</Link> : <span />}
      <span>Página {pagina} de {ultima}</span>
      {pagina < ultima ? <Link className="botao-sec" href={href(pagina + 1)}>Próxima</Link> : <span />}
    </nav>
  );
}

// Lista vazia: sem filtro = nada publicado ainda; com filtro = nada encontrado.
export function ListaVazia({ icone, filtrando }: { icone: NomeIcone; filtrando: boolean }) {
  return filtrando
    ? <EstadoVazio icone={icone} titulo="Nada encontrado" texto="Tente outra busca ou limpe os filtros." />
    : <EstadoVazio icone={icone} titulo={VAZIO_BIBLIOTECA} />;
}

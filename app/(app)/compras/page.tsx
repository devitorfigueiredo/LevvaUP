import Link from "next/link";
import { Icone } from "@/components/Icone";
import { contexto } from "@/lib/contexto";
import { criarLista } from "./acoes";

export const metadata = { title: "Compras" };

export default async function Page() {
  const ctx = await contexto();
  // RLS: listas da minha família + minhas listas individuais.
  const { data } = await ctx.supabase.from("listas_compras").select("id, nome, tipo, status, familia_id, criado_em, lista_itens(count)")
    .order("criado_em", { ascending: false }).limit(60);
  const listas = (data ?? []) as { id: string; nome: string; tipo: string; status: string; familia_id: string | null; criado_em: string; lista_itens: { count: number }[] }[];
  const abertas = listas.filter((l) => l.status === "aberta");
  const historico = listas.filter((l) => l.status === "concluida");
  const Item = ({ l }: { l: (typeof listas)[number] }) => (
    <li><Link href={`/compras/${l.id}`}><Icone nome="compras" />{l.nome}
      <span className="chip">{l.familia_id ? "família" : "individual"}</span>
      <span className="card-apoio">{l.lista_itens[0]?.count ?? 0} itens</span><Icone nome="seta" tamanho={18} className="seta" /></Link></li>
  );
  return (
    <main>
      <h1>Lista de compras</h1>
      <p className="dica">As listas mostram só produtos e quantidades. Nada sobre saúde, alergias ou de quem é cada item.</p>
      {abertas.length ? <ul className="lista-links">{abertas.map((l) => <Item key={l.id} l={l} />)}</ul>
        : <p className="card-apoio">Nenhuma lista aberta. Crie uma abaixo ou leve os ingredientes do cardápio em <Link href="/alimentacao">Alimentação</Link>.</p>}

      <details className="card" open={!abertas.length}>
        <summary>Nova lista</summary>
        <form action={criarLista}>
          <p><label htmlFor="nome">Nome</label><input id="nome" name="nome" className="campo" maxLength={80} placeholder="Ex.: Compras da semana" /></p>
          <div className="form-linha">
            <p><label htmlFor="tipo">Tipo</label><select id="tipo" name="tipo" className="campo">
              <option value="semanal">Semanal</option><option value="mensal">Mensal</option><option value="personalizada">Personalizada</option></select></p>
            {ctx.familiaId && <p><label htmlFor="escopo">De quem</label><select id="escopo" name="escopo" className="campo">
              <option value="familia">Família (todos veem)</option><option value="individual">Só minha</option></select></p>}
          </div>
          {listas.length > 0 && (
            <p><label htmlFor="origem">Reaproveitar uma lista anterior (opcional)</label>
              <select id="origem" name="origem" className="campo"><option value="">Começar vazia</option>
                {listas.map((l) => <option key={l.id} value={l.id}>{l.nome}</option>)}</select></p>
          )}
          <button className="botao">Criar lista</button>
        </form>
      </details>

      {historico.length > 0 && (<><h2>Histórico</h2><ul className="lista-links">{historico.map((l) => <Item key={l.id} l={l} />)}</ul></>)}
      <div className="grade-cards">
        <Link className="card" href="/estoque"><span className="card-titulo"><Icone nome="habito" tamanho={20} />Geladeira e despensa</span></Link>
        <Link className="card" href="/mercados"><span className="card-titulo"><Icone nome="evolucao" tamanho={20} />Mercados, preços e orçamento</span></Link>
      </div>
    </main>
  );
}

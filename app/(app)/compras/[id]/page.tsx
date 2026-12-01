import Link from "next/link";
import { notFound } from "next/navigation";
import { Icone } from "@/components/Icone";
import {
  aComprar, CATEGORIAS_COMPRA, embalagemSugerida, formatarQtd, textoWhatsApp, UNIDADES_ENTRADA, arredondarEmbalagem,
  type Base, type CategoriaCompra,
} from "@/lib/compras";
import { contexto } from "@/lib/contexto";
import { adicionarItem, atualizarItem, concluirLista } from "../acoes";
import { Imprimir } from "./Imprimir";

export const metadata = { title: "Lista de compras" };

type Item = {
  id: string; nome: string; categoria: CategoriaCompra; unidade: Base; qtd_manual: number; qtd_cardapio: number; qtd_estoque: number;
  comprado: boolean; qtd_comprada: number | null; preco_pago: number | null;
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await contexto();
  const [{ data: lista }, { data: itensDb }, { data: mercados }] = await Promise.all([
    ctx.supabase.from("listas_compras").select("id, nome, status, familia_id").eq("id", id).maybeSingle(),
    ctx.supabase.from("lista_itens").select("id, nome, categoria, unidade, qtd_manual, qtd_cardapio, qtd_estoque, comprado, qtd_comprada, preco_pago").eq("lista_id", id).order("nome"),
    ctx.supabase.from("mercados").select("id, nome").eq(ctx.filtroCasa[0], ctx.filtroCasa[1]).order("nome"),
  ]);
  if (!lista) notFound();
  const itens = ((itensDb ?? []) as Item[]).map((i) => ({ ...i, falta: aComprar({ qtd_manual: Number(i.qtd_manual), qtd_cardapio: Number(i.qtd_cardapio), qtd_estoque: Number(i.qtd_estoque) }) }));
  const zap = textoWhatsApp(lista.nome, itens.map((i) => ({ nome: i.nome, categoria: i.categoria, qtd: i.falta, unidade: i.unidade, comprado: i.comprado })));
  const total = itens.reduce((s, i) => s + Number(i.preco_pago ?? 0), 0);

  return (
    <main>
      <p className="nao-imprimir"><Link href="/compras">‹ Listas</Link></p>
      <h1>{lista.nome}</h1>
      <p className="dica">{lista.familia_id ? "Lista da família: todos os membros veem e podem marcar." : "Lista individual."} {lista.status === "concluida" && "Concluída."}</p>
      <div className="linha-acoes nao-imprimir">
        <a className="botao" href={`https://wa.me/?text=${encodeURIComponent(zap)}`} target="_blank" rel="noopener noreferrer">Enviar no WhatsApp</a>
        <Imprimir />
        <form action={concluirLista}><input type="hidden" name="lista" value={lista.id} />
          <input type="hidden" name="status" value={lista.status === "aberta" ? "concluida" : "aberta"} />
          <button className="botao botao-sec">{lista.status === "aberta" ? "Concluir lista" : "Reabrir"}</button>
        </form>
      </div>

      {(Object.keys(CATEGORIAS_COMPRA) as CategoriaCompra[]).map((c) => {
        const doGrupo = itens.filter((i) => i.categoria === c);
        if (!doGrupo.length) return null;
        return (
          <section key={c} className="card">
            <h2 className="card-titulo">{CATEGORIAS_COMPRA[c]}</h2>
            <ul className="biblioteca-lista">
              {doGrupo.map((i) => {
                const emb = embalagemSugerida(i.falta, i.unidade);
                const arr = arredondarEmbalagem(i.falta, emb);
                return (
                  <li key={i.id}>
                    <p><strong style={i.comprado ? { textDecoration: "line-through" } : undefined}>{i.nome}</strong> — {formatarQtd(i.falta, i.unidade)}
                      {i.comprado && <> <span className="chip ok">comprado{i.qtd_comprada ? ` ${formatarQtd(Number(i.qtd_comprada), i.unidade)}` : ""}{i.preco_pago != null ? ` · R$ ${Number(i.preco_pago).toFixed(2).replace(".", ",")}` : ""}</span></>}</p>
                    <p className="dica">
                      {Number(i.qtd_manual) > 0 && `Manual: ${formatarQtd(Number(i.qtd_manual), i.unidade)}. `}
                      {Number(i.qtd_cardapio) > 0 && `Cardápio: ${formatarQtd(Number(i.qtd_cardapio), i.unidade)}. `}
                      {Number(i.qtd_estoque) > 0 && `Já tem em casa: ${formatarQtd(Number(i.qtd_estoque), i.unidade)}. `}
                      {!i.comprado && i.falta > 0 && i.unidade !== "un" && `Sugestão: ${arr.embalagens} × ${formatarQtd(emb, i.unidade)}.`}
                    </p>
                    {!i.comprado && lista.status === "aberta" && (
                      <details className="nao-imprimir">
                        <summary>Comprei / editar</summary>
                        <form action={atualizarItem}>
                          <input type="hidden" name="id" value={i.id} /><input type="hidden" name="acao" value="comprar" />
                          <div className="form-linha">
                            <p><label htmlFor={`q-${i.id}`}>Quantidade comprada ({i.unidade})</label><input id={`q-${i.id}`} name="qtd" className="campo" inputMode="decimal" defaultValue={String(i.falta > 0 ? arr.total || i.falta : 1)} /></p>
                            <p><label htmlFor={`v-${i.id}`}>Preço pago (R$)</label><input id={`v-${i.id}`} name="preco" className="campo" inputMode="decimal" /></p>
                            <p><label htmlFor={`m-${i.id}`}>Mercado</label><select id={`m-${i.id}`} name="mercado" className="campo"><option value="">—</option>{(mercados ?? []).map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></p>
                            <p><label htmlFor={`l-${i.id}`}>Guardar em</label><select id={`l-${i.id}`} name="local" className="campo"><option value="despensa">Despensa</option><option value="geladeira">Geladeira</option><option value="freezer">Freezer</option></select></p>
                            <p><label htmlFor={`d-${i.id}`}>Validade</label><input id={`d-${i.id}`} name="validade" type="date" className="campo" /></p>
                          </div>
                          <button className="botao">Confirmar compra e guardar</button>
                        </form>
                        <form action={atualizarItem}>
                          <input type="hidden" name="id" value={i.id} /><input type="hidden" name="acao" value="remover" />
                          <button className="botao-texto">Remover da lista</button>
                        </form>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!itens.length && <p className="card-apoio">Lista vazia.</p>}
      {total > 0 && <p><strong>Total pago até agora: R$ {total.toFixed(2).replace(".", ",")}</strong></p>}

      {lista.status === "aberta" && (
        <details className="card nao-imprimir" open={!itens.length}>
          <summary><Icone nome="plus" tamanho={18} />Adicionar produto</summary>
          <form action={adicionarItem}>
            <input type="hidden" name="lista" value={lista.id} />
            <p><label htmlFor="nome">Produto</label><input id="nome" name="nome" className="campo" maxLength={120} required /></p>
            <div className="form-linha">
              <p><label htmlFor="qtd">Quantidade</label><input id="qtd" name="qtd" className="campo" inputMode="decimal" defaultValue="1" /></p>
              <p><label htmlFor="unidade">Unidade</label><select id="unidade" name="unidade" className="campo">{Object.entries(UNIDADES_ENTRADA).map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></p>
              <p><label htmlFor="categoria">Seção</label><select id="categoria" name="categoria" className="campo">{Object.entries(CATEGORIAS_COMPRA).map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></p>
            </div>
            <button className="botao">Adicionar</button>
          </form>
        </details>
      )}
      <p className="dica nao-imprimir">Em breve: leitura de código de barras e de nota fiscal (estrutura preparada).</p>
    </main>
  );
}

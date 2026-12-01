import Link from "next/link";
import { Icone } from "@/components/Icone";
import { carregarCandidatas } from "@/lib/cardapioDados";
import { AVISO_VALIDADE, CATEGORIAS_COMPRA, chaveProduto, emFalta, formatarQtd, situacaoValidade, UNIDADES_ENTRADA, type Base } from "@/lib/compras";
import { contexto } from "@/lib/contexto";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { cadastrar, editar, movimentar } from "./acoes";

export const metadata = { title: "Geladeira e despensa" };

type Item = {
  id: string; chave: string; nome: string; quantidade: number; unidade: Base; local: string; validade: string | null;
  aberto_em: string | null; estoque_minimo: number | null; lote: string | null;
  estoque_movimentos: { tipo: string; quantidade: number; saldo_apos: number; motivo: string | null; criado_em: string }[];
};
const LOCAIS = { geladeira: "Geladeira", freezer: "Freezer", despensa: "Despensa" } as const;
const SITUACAO = { vencido: ["perigo", "venceu"], vence_logo: ["aviso", "vence logo"], ok: ["ok", "na validade"], sem_data: ["", "sem validade"] } as const;
const UN_BASE: Record<Base, string> = { g: "g", ml: "ml", un: "un" };

export default async function Page() {
  const ctx = await contexto();
  const hoje = hojeEmSaoPaulo();
  const [{ data }, { data: mercados }, candidatas] = await Promise.all([
    ctx.supabase.from("estoque_itens").select("id, chave, nome, quantidade, unidade, local, validade, aberto_em, estoque_minimo, lote, estoque_movimentos(tipo, quantidade, saldo_apos, motivo, criado_em)")
      .eq(ctx.filtroCasa[0], ctx.filtroCasa[1]).order("validade", { ascending: true, nullsFirst: false }).order("criado_em", { referencedTable: "estoque_movimentos", ascending: false }),
    ctx.supabase.from("mercados").select("id, nome").eq(ctx.filtroCasa[0], ctx.filtroCasa[1]).order("nome"),
    carregarCandidatas(ctx.supabase),
  ]);
  const itens = ((data ?? []) as Item[]).map((i) => ({ ...i, quantidade: Number(i.quantidade), situacao: situacaoValidade(i.validade, hoje) }));
  const faltando = itens.filter((i) => emFalta({ quantidade: i.quantidade, estoque_minimo: i.estoque_minimo === null ? null : Number(i.estoque_minimo) }));
  const vencendo = itens.filter((i) => i.situacao === "vence_logo" && i.quantidade > 0);

  // Receitas possíveis com o que há em casa (todos os ingredientes com saldo suficiente, nada vencido);
  // primeiro as que usam itens que vencem logo.
  const saldo = new Map<string, number>();
  for (const i of itens) if (i.situacao !== "vencido" && i.unidade === "g") saldo.set(i.chave, (saldo.get(i.chave) ?? 0) + i.quantidade);
  const urgentes = new Set(vencendo.map((i) => i.chave));
  const possiveis = candidatas
    .filter((c) => c.itens.length && c.itens.every((x) => (saldo.get(chaveProduto(x.nome, x.alimentoId)) ?? 0) >= x.gramas / c.porcoes))
    .map((c) => ({ c, urgente: c.itens.some((x) => urgentes.has(chaveProduto(x.nome, x.alimentoId))) }))
    .sort((a, b) => Number(b.urgente) - Number(a.urgente));

  return (
    <main>
      <h1>Geladeira, freezer e despensa</h1>
      <p className="dica">{ctx.familiaId ? "Estoque da família: todos os membros veem e atualizam." : "Seu estoque."}</p>
      <p className="alerta" role="note">{AVISO_VALIDADE}</p>

      {(faltando.length > 0 || vencendo.length > 0) && (
        <section className="card" aria-labelledby="h-alertas">
          <h2 id="h-alertas" className="card-titulo">Atenção</h2>
          {vencendo.length > 0 && <p>Vencem nos próximos 3 dias: {vencendo.map((i) => i.nome).join(", ")}.</p>}
          {faltando.length > 0 && <p>Em falta ou abaixo do mínimo: {faltando.map((i) => i.nome).join(", ")}.</p>}
        </section>
      )}

      {possiveis.length > 0 && (
        <section className="card" aria-labelledby="h-rec">
          <h2 id="h-rec" className="card-titulo">Dá para fazer com o que tem em casa</h2>
          <ul className="atalhos">{possiveis.slice(0, 6).map(({ c, urgente }) => (
            <li key={c.id}><Link href={`/biblioteca/receitas/${c.id}`}>{c.titulo}{urgente && " · usa item que vence logo"} <Icone nome="seta" tamanho={18} /></Link></li>
          ))}</ul>
        </section>
      )}

      {(Object.keys(LOCAIS) as (keyof typeof LOCAIS)[]).map((local) => {
        const doLocal = itens.filter((i) => i.local === local);
        if (!doLocal.length) return null;
        return (
          <section key={local} className="card">
            <h2 className="card-titulo">{LOCAIS[local]}</h2>
            <ul className="biblioteca-lista">
              {doLocal.map((i) => {
                const [cls, rot] = SITUACAO[i.situacao];
                return (
                  <li key={i.id}>
                    <p><strong>{i.nome}</strong> — {formatarQtd(i.quantidade, i.unidade)} <span className={`chip ${cls}`}>{rot}</span>
                      {i.validade && <span className="dica"> · validade {i.validade.split("-").reverse().join("/")}</span>}
                      {i.aberto_em && <span className="dica"> · aberto em {i.aberto_em.split("-").reverse().join("/")}</span>}</p>
                    <details>
                      <summary>Movimentar / editar / histórico</summary>
                      <form action={movimentar} className="form-linha">
                        <input type="hidden" name="id" value={i.id} /><input type="hidden" name="unidade" value={UN_BASE[i.unidade]} />
                        <p><label htmlFor={`t-${i.id}`}>Tipo</label><select id={`t-${i.id}`} name="tipo" className="campo">
                          <option value="saida">Saída (usei/descartei)</option><option value="entrada">Entrada</option><option value="ajuste">Corrigir saldo para</option></select></p>
                        <p><label htmlFor={`q-${i.id}`}>Quantidade ({i.unidade})</label><input id={`q-${i.id}`} name="qtd" className="campo" inputMode="decimal" /></p>
                        <p><label htmlFor={`mo-${i.id}`}>Motivo</label><input id={`mo-${i.id}`} name="motivo" className="campo" maxLength={120} /></p>
                        <p><button className="botao">Registrar</button></p>
                      </form>
                      <form action={editar} className="form-linha">
                        <input type="hidden" name="id" value={i.id} /><input type="hidden" name="acao" value="salvar" />
                        <p><label htmlFor={`l-${i.id}`}>Local</label><select id={`l-${i.id}`} name="local" className="campo" defaultValue={i.local}>
                          {Object.entries(LOCAIS).map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></p>
                        <p><label htmlFor={`a-${i.id}`}>Aberto em</label><input id={`a-${i.id}`} name="aberto_em" type="date" className="campo" defaultValue={i.aberto_em ?? ""} /></p>
                        <p><label htmlFor={`v-${i.id}`}>Validade</label><input id={`v-${i.id}`} name="validade" type="date" className="campo" defaultValue={i.validade ?? ""} /></p>
                        <p><label htmlFor={`mi-${i.id}`}>Mínimo ({i.unidade})</label><input id={`mi-${i.id}`} name="minimo" className="campo" inputMode="decimal" defaultValue={i.estoque_minimo ?? ""} /></p>
                        <p><button className="botao botao-sec">Salvar</button></p>
                      </form>
                      <form action={editar}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="acao" value="remover" />
                        <button className="botao-texto">Remover do estoque</button></form>
                      <ol className="dica">{i.estoque_movimentos.slice(0, 8).map((m, k) => (
                        <li key={k}>{new Date(m.criado_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} · {m.tipo} {formatarQtd(Number(m.quantidade), i.unidade)} → saldo {formatarQtd(Number(m.saldo_apos), i.unidade)}{m.motivo ? ` (${m.motivo})` : ""}</li>
                      ))}</ol>
                    </details>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!itens.length && <p className="card-apoio">Nada cadastrado ainda. Compras confirmadas na lista entram aqui sozinhas.</p>}

      <details className="card" open={!itens.length}>
        <summary><Icone nome="plus" tamanho={18} />Cadastrar produto</summary>
        <form action={cadastrar}>
          <p><label htmlFor="nome">Alimento ou produto</label><input id="nome" name="nome" className="campo" maxLength={120} required /></p>
          <div className="form-linha">
            <p><label htmlFor="qtd">Quantidade</label><input id="qtd" name="qtd" className="campo" inputMode="decimal" required /></p>
            <p><label htmlFor="unidade">Unidade</label><select id="unidade" name="unidade" className="campo">{Object.entries(UNIDADES_ENTRADA).map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></p>
            <p><label htmlFor="local">Local</label><select id="local" name="local" className="campo">{Object.entries(LOCAIS).map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></p>
            <p><label htmlFor="categoria">Seção</label><select id="categoria" name="categoria" className="campo">{Object.entries(CATEGORIAS_COMPRA).map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></p>
          </div>
          <div className="form-linha">
            <p><label htmlFor="comprado_em">Compra</label><input id="comprado_em" name="comprado_em" type="date" className="campo" /></p>
            <p><label htmlFor="aberto_em">Abertura</label><input id="aberto_em" name="aberto_em" type="date" className="campo" /></p>
            <p><label htmlFor="validade">Validade</label><input id="validade" name="validade" type="date" className="campo" /></p>
          </div>
          <div className="form-linha">
            <p><label htmlFor="preco">Preço pago (R$)</label><input id="preco" name="preco" className="campo" inputMode="decimal" /></p>
            <p><label htmlFor="mercado">Mercado</label><select id="mercado" name="mercado" className="campo"><option value="">—</option>{(mercados ?? []).map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></p>
            <p><label htmlFor="lote">Lote (opcional)</label><input id="lote" name="lote" className="campo" maxLength={40} /></p>
            <p><label htmlFor="minimo">Estoque mínimo</label><input id="minimo" name="minimo" className="campo" inputMode="decimal" /></p>
          </div>
          <button className="botao">Cadastrar</button>
        </form>
      </details>
    </main>
  );
}

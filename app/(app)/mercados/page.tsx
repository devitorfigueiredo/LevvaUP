import { carregarCandidatas } from "@/lib/cardapioDados";
import {
  brl, CATEGORIAS_COMPRA, chaveProduto, custoDe, estatisticas, inicioDaSemana, inicioDoMes, isoData, precoUnitario,
  resumoGastos, rotuloUnitario, substituicaoEconomica, UNIDADES_ENTRADA, type Base, type Preco,
} from "@/lib/compras";
import { contexto } from "@/lib/contexto";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { registrarPreco, removerPreco, salvarMercado, salvarOrcamento } from "./acoes";

export const metadata = { title: "Mercados, preços e orçamento" };

type LinhaPreco = { id: string; chave: string; nome: string; categoria: string; preco: number; quantidade: number; unidade: Base; data: string; origem: string; mercados: { nome: string } | null };
const dataBr = (d: string) => d.split("-").reverse().join("/");

export default async function Page() {
  const ctx = await contexto();
  const hoje = hojeEmSaoPaulo();
  const sem = isoData(inicioDaSemana(hoje));
  const semFim = isoData(new Date(inicioDaSemana(hoje).getTime() + 6 * 86400000));
  const mes = isoData(inicioDoMes(hoje));
  const mesFim = isoData(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0));
  const [{ data: mercados }, { data: precosDb }, { data: orcs }, candidatas, { data: refs }, { data: subs }] = await Promise.all([
    ctx.supabase.from("mercados").select("id, nome, tipo, bairro").eq(ctx.filtroCasa[0], ctx.filtroCasa[1]).order("nome"),
    ctx.supabase.from("precos").select("id, chave, nome, categoria, preco, quantidade, unidade, data, origem, mercados(nome)").eq(ctx.filtroCasa[0], ctx.filtroCasa[1]).order("data", { ascending: false }).limit(1000),
    ctx.supabase.from("orcamentos").select("tipo, inicio, valor").eq(ctx.filtroCasa[0], ctx.filtroCasa[1]).in("inicio", [sem, mes]),
    carregarCandidatas(ctx.supabase),
    ctx.supabase.from("refeicoes").select("receita_id, porcoes").gte("data", sem).lte("data", semFim).not("receita_id", "is", null),
    ctx.supabase.from("substituicoes").select("alimento_id, substituto_id, substituto:alimentos!substituicoes_substituto_id_fkey(nome)"),
  ]);
  const precos = ((precosDb ?? []) as unknown as LinhaPreco[]).map((p) => ({ ...p, preco: Number(p.preco), quantidade: Number(p.quantidade) }));
  const porChave = new Map<string, LinhaPreco[]>();
  for (const p of precos) porChave.set(p.chave, [...(porChave.get(p.chave) ?? []), p]);
  const stats = [...porChave.entries()].map(([chave, ps]) => ({
    chave, nome: ps[0].nome, unidade: ps[0].unidade,
    e: estatisticas(ps.filter((p) => p.unidade === ps[0].unidade).map((p): Preco => ({ ...p, mercado: p.mercados?.nome ?? null })), hoje)!,
    porMercado: Object.entries(ps.reduce<Record<string, LinhaPreco>>((m, p) => { const k = p.mercados?.nome ?? "Sem mercado"; if (!m[k] && p.unidade === ps[0].unidade) m[k] = p; return m; }, {})),
  })).sort((a, b) => a.nome.localeCompare(b.nome));

  // Referência de custo: último preço por kg/L/un de cada produto (data informada junto).
  const ref = new Map(stats.map((s) => [s.chave, s.e.ultimo.valor]));
  const custoReceita = (c: (typeof candidatas)[number]) => {
    let total = 0, faltam = 0;
    for (const i of c.itens) {
      const u = ref.get(chaveProduto(i.nome, i.alimentoId));
      if (u === undefined) faltam++; else total += custoDe(i.gramas, "g", u);
    }
    return { total, porPorcao: total / c.porcoes, faltam };
  };
  const custos = candidatas.filter((c) => c.itens.length).map((c) => ({ c, ...custoReceita(c) })).sort((a, b) => Math.sign(a.faltam) - Math.sign(b.faltam) || a.porPorcao - b.porPorcao);
  const porId = new Map(custos.map((x) => [x.c.id, x]));
  const cardapio = (refs ?? []).reduce((s, r) => { const x = porId.get(r.receita_id); return x ? { total: s.total + x.porPorcao * Number(r.porcoes ?? 1), incompleto: s.incompleto || x.faltam > 0 } : { ...s, incompleto: true }; }, { total: 0, incompleto: false });

  const gastos = precos.filter((p) => p.origem === "compra").map((p) => ({ valor: p.preco, categoria: p.categoria, mercado: p.mercados?.nome ?? null, data: p.data }));
  const orc = (t: string, i: string) => { const o = (orcs ?? []).find((x) => x.tipo === t && x.inicio === i); return o ? Number(o.valor) : null; };
  const rSem = resumoGastos(gastos, sem, semFim, orc("semanal", sem));
  const rMes = resumoGastos(gastos, mes, mesFim, orc("mensal", mes));

  // Substituições econômicas: só entre pares cadastrados (e revisados) na biblioteca, com preço registrado dos dois.
  const economias = (subs ?? []).flatMap((s) => {
    const atual = ref.get(`a:${s.alimento_id}`), alt = ref.get(`a:${s.substituto_id}`);
    if (atual === undefined || alt === undefined) return [];
    const nomeAtual = stats.find((x) => x.chave === `a:${s.alimento_id}`)?.nome ?? "";
    const r = substituicaoEconomica(atual, [{ nome: (s.substituto as unknown as { nome: string } | null)?.nome ?? "", unit: alt }]);
    return r ? [{ de: nomeAtual, ...r }] : [];
  });

  const Resumo = ({ titulo, r }: { titulo: string; r: ReturnType<typeof resumoGastos> }) => (
    <div>
      <h3>{titulo}</h3>
      <p>Gasto: <strong>{brl(r.total)}</strong>{r.orcado !== null && <> de {brl(r.orcado)} previstos · {r.estourou ? <span className="chip perigo">acima em {brl(-r.saldo!)}</span> : <span className="chip ok">sobram {brl(r.saldo!)}</span>}</>}</p>
      {Object.keys(r.porCategoria).length > 0 && <p className="dica">Por categoria: {Object.entries(r.porCategoria).map(([k, v]) => `${CATEGORIAS_COMPRA[k as keyof typeof CATEGORIAS_COMPRA] ?? k} ${brl(v)}`).join(" · ")}</p>}
      {Object.keys(r.porMercado).length > 0 && <p className="dica">Por mercado: {Object.entries(r.porMercado).map(([k, v]) => `${k} ${brl(v)}`).join(" · ")}</p>}
    </div>
  );

  return (
    <main>
      <h1>Mercados, preços e orçamento</h1>
      <p className="dica">Preços registrados por você ou pelas compras confirmadas, sempre com a data. Não são ofertas atuais.</p>

      <section className="card" aria-labelledby="h-orc">
        <h2 id="h-orc" className="card-titulo">Orçamento previsto × realizado</h2>
        <Resumo titulo={`Semana (${dataBr(sem)} a ${dataBr(semFim)})`} r={rSem} />
        <Resumo titulo="Mês" r={rMes} />
        <form action={salvarOrcamento} className="form-linha">
          <p><label htmlFor="tipo-o">Orçamento</label><select id="tipo-o" name="tipo" className="campo"><option value="semanal">Desta semana</option><option value="mensal">Deste mês</option></select></p>
          <p><label htmlFor="valor-o">Valor (R$)</label><input id="valor-o" name="valor" className="campo" inputMode="decimal" /></p>
          <p><button className="botao botao-sec">Salvar</button></p>
        </form>
        {refs && refs.length > 0 && <p>Custo estimado do cardápio desta semana: <strong>{brl(cardapio.total)}</strong>{cardapio.incompleto && " (parcial: faltam preços de alguns ingredientes)"}</p>}
      </section>

      <section className="card" aria-labelledby="h-prec">
        <h2 id="h-prec" className="card-titulo">Comparar preços</h2>
        {!stats.length && <p className="card-apoio">Nenhum preço registrado. Registre abaixo ou confirme compras na lista.</p>}
        <div className="rolagem"><table className="tabela">
          <thead><tr><th>Produto</th><th className="num">Último</th><th className="num">Menor</th><th className="num">Médio</th><th>Por mercado (último)</th></tr></thead>
          <tbody>{stats.map((s) => (
            <tr key={s.chave}>
              <td>{s.nome}<br /><span className="dica">{rotuloUnitario(s.unidade)} · {s.e.registros} registro(s)</span></td>
              <td className="num">{brl(s.e.ultimo.valor)}<br /><span className="dica">{dataBr(s.e.ultimo.data)}{s.e.antigo && " · antigo"}</span></td>
              <td className="num">{brl(s.e.menor.valor)}<br /><span className="dica">{dataBr(s.e.menor.data)}</span></td>
              <td className="num">{brl(s.e.medio)}</td>
              <td>{s.porMercado.map(([m, p]) => `${m}: ${brl(precoUnitario(p))} (${dataBr(p.data)})`).join(" · ")}</td>
            </tr>))}</tbody>
        </table></div>
      </section>

      {custos.length > 0 && (
        <section className="card" aria-labelledby="h-custo">
          <h2 id="h-custo" className="card-titulo">Custo por receita e por porção</h2>
          <div className="rolagem"><table className="tabela">
            <thead><tr><th>Receita</th><th className="num">Total</th><th className="num">Por porção</th></tr></thead>
            <tbody>{custos.map(({ c, total, porPorcao, faltam }) => (
              <tr key={c.id}><td>{c.titulo}{faltam > 0 && <span className="dica"> · sem preço de {faltam} ingrediente(s)</span>}</td>
                <td className="num">{faltam === c.itens.length ? "—" : `${brl(total)}${faltam ? " (parcial)" : ""}`}</td><td className="num">{faltam === c.itens.length ? "—" : `${brl(porPorcao)}${faltam ? " (parcial)" : ""}`}</td></tr>))}</tbody>
          </table></div>
          <p className="dica">Calculado com o último preço registrado de cada ingrediente, proporcional à quantidade da receita.</p>
        </section>
      )}

      {economias.length > 0 && (
        <section className="card"><h2 className="card-titulo">Substituições mais econômicas</h2>
          <ul>{economias.map((e) => <li key={e.de + e.nome}>{e.de} → {e.nome}: cerca de {Math.round(e.economia * 100)}% mais barato (pelos preços registrados)</li>)}</ul></section>
      )}

      <details className="card">
        <summary>Registrar preço</summary>
        <form action={registrarPreco}>
          <p><label htmlFor="nome-p">Produto</label><input id="nome-p" name="nome" className="campo" maxLength={120} required /></p>
          <div className="form-linha">
            <p><label htmlFor="preco-p">Preço (R$)</label><input id="preco-p" name="preco" className="campo" inputMode="decimal" required /></p>
            <p><label htmlFor="qtd-p">Embalagem</label><input id="qtd-p" name="qtd" className="campo" inputMode="decimal" defaultValue="1" /></p>
            <p><label htmlFor="un-p">Unidade</label><select id="un-p" name="unidade" className="campo">{Object.entries(UNIDADES_ENTRADA).map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></p>
          </div>
          <div className="form-linha">
            <p><label htmlFor="merc-p">Mercado</label><select id="merc-p" name="mercado" className="campo"><option value="">—</option>{(mercados ?? []).map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></p>
            <p><label htmlFor="data-p">Data do preço</label><input id="data-p" name="data" type="date" className="campo" defaultValue={isoData(hoje)} /></p>
            <p><label htmlFor="cat-p">Seção</label><select id="cat-p" name="categoria" className="campo">{Object.entries(CATEGORIAS_COMPRA).map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></p>
          </div>
          <button className="botao">Registrar</button>
        </form>
        {precos.filter((p) => p.origem === "manual").slice(0, 10).map((p) => (
          <form key={p.id} action={removerPreco} className="linha-acoes"><input type="hidden" name="id" value={p.id} />
            <span className="dica">{dataBr(p.data)} · {p.nome} · {brl(p.preco)}</span><button className="botao-texto">Apagar</button></form>
        ))}
      </details>

      <details className="card">
        <summary>Supermercados e fornecedores ({mercados?.length ?? 0})</summary>
        <ul>{(mercados ?? []).map((m) => <li key={m.id}>{m.nome} <span className="dica">{m.tipo}{m.bairro ? ` · ${m.bairro}` : ""}</span></li>)}</ul>
        <form action={salvarMercado} className="form-linha">
          <p><label htmlFor="nome-m">Nome</label><input id="nome-m" name="nome" className="campo" maxLength={80} required /></p>
          <p><label htmlFor="tipo-m">Tipo</label><select id="tipo-m" name="tipo" className="campo">
            {["mercado", "feira", "atacado", "fornecedor", "online", "outro"].map((t) => <option key={t} value={t}>{t}</option>)}</select></p>
          <p><label htmlFor="bairro-m">Bairro</label><input id="bairro-m" name="bairro" className="campo" maxLength={80} /></p>
          <p><button className="botao botao-sec">Adicionar</button></p>
        </form>
      </details>
    </main>
  );
}

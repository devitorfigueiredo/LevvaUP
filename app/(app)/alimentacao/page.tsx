import Link from "next/link";
import { Icone } from "@/components/Icone";
import { SeletorPerfil } from "@/components/SeletorPerfil";
import { alternativas, datasDoPeriodo, estimativaDoDia, METODOLOGIA_NUTRICIONAL, MOMENTOS, type Momento } from "@/lib/cardapio";
import { carregarCandidatas, preferenciasDe } from "@/lib/cardapioDados";
import { isoData } from "@/lib/compras";
import { contexto } from "@/lib/contexto";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { adicionar, atualizar, gerar } from "./acoes";
import { levarParaLista } from "../compras/acoes";

export const metadata = { title: "Alimentação" };

type Refeicao = {
  id: string; data: string; momento: Momento; horario: string | null; receita_id: string | null; descricao: string | null;
  porcoes: number | null; feita_em: string | null; familia_id: string | null; origem: string;
};
const DIA = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" });

export default async function Page({ searchParams }: { searchParams: Promise<{ inicio?: string; sem?: string }> }) {
  const ctx = await contexto();
  const sp = await searchParams;
  const inicio = /^\d{4}-\d{2}-\d{2}$/.test(sp.inicio ?? "") ? new Date(sp.inicio + "T12:00:00") : hojeEmSaoPaulo();
  const datas = datasDoPeriodo(inicio, "semana");
  const candidatas = await carregarCandidatas(ctx.supabase);
  const porId = new Map(candidatas.map((c) => [c.id, c]));
  const prefs = preferenciasDe([ctx.avaliacao?.respostas ?? {}]);

  let q = ctx.supabase.from("refeicoes").select("id, data, momento, horario, receita_id, descricao, porcoes, feita_em, familia_id, origem")
    .gte("data", datas[0]).lte("data", datas[6]).order("data").order("horario");
  q = ctx.familiaId && ctx.perfil.tipo === "eu"
    ? q.or(`${ctx.filtroPerfil[0]}.eq.${ctx.filtroPerfil[1]},familia_id.eq.${ctx.familiaId}`)
    : ctx.familiaId ? q.or(`dependente_id.eq.${ctx.filtroPerfil[1]},familia_id.eq.${ctx.familiaId}`) : q.eq(ctx.filtroPerfil[0], ctx.filtroPerfil[1]);
  const { data } = await q;
  const refeicoes = (data ?? []) as Refeicao[];
  const semEstimativa = ctx.resultado.bloqueios.includes("estimativa_calorica");
  const anterior = isoData(new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() - 7));
  const proxima = isoData(new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + 7));
  const semAvaliacao = !ctx.avaliacao;

  return (
    <main>
      <h1>Alimentação · {ctx.nomePerfil.split(" ")[0]}</h1>
      <SeletorPerfil perfil={ctx.perfil} dependentes={ctx.dependentes} />
      {semAvaliacao && <p className="alerta">Ainda sem avaliação para este perfil: o cardápio não conhece alergias e restrições. <Link href="/avaliacao">Fazer avaliação</Link></p>}
      {sp.sem && (
        <p className="alerta" role="status">Sem receita compatível para: {sp.sem.split(",").filter((m) => m in MOMENTOS).map((m) => MOMENTOS[m as Momento].rotulo).join(", ")}.
          O app não inventa opções: adicione uma refeição manualmente ou peça novas receitas revisadas.</p>
      )}
      {(prefs.alergias.length > 0 || prefs.restricoes.length > 0) && (
        <p className="dica">Considerando: {[...prefs.restricoes, ...prefs.alergias.map((a) => `alergia a ${a}`)].join(", ")}. Alimentos sem informação de alergênicos ficam fora.</p>
      )}

      <details className="card">
        <summary>Gerar cardápio</summary>
        <form action={gerar}>
          <input type="hidden" name="inicio" value={datas[0]} />
          <fieldset className="opcoes compacto">
            <legend>Período (a partir de {datas[0].split("-").reverse().join("/")})</legend>
            <label><input type="radio" name="periodo" value="dia" />Dia</label>
            <label><input type="radio" name="periodo" value="semana" defaultChecked />Semana</label>
            <label><input type="radio" name="periodo" value="mes" />Mês</label>
          </fieldset>
          <fieldset className="opcoes lista">
            <legend>Refeições</legend>
            {(Object.keys(MOMENTOS) as Momento[]).map((m) => (
              <label key={m}><input type="checkbox" name="momentos" value={m} defaultChecked={["cafe", "almoco", "jantar"].includes(m)} />{MOMENTOS[m].rotulo}</label>
            ))}
          </fieldset>
          {ctx.familiaId && ctx.perfil.tipo === "eu" && (
            <p><label><input type="checkbox" name="familia" /> Refeições da família (aparecem para todos os membros)</label></p>
          )}
          <p className="dica">Regerar troca só refeições geradas e ainda não feitas. As que você adicionou ficam.</p>
          <button className="botao">Gerar</button>
        </form>
      </details>

      <div className="linha-acoes">
        <Link className="botao botao-sec" href={`/alimentacao?inicio=${anterior}`}>‹ Semana anterior</Link>
        <Link className="botao botao-sec" href={`/alimentacao?inicio=${proxima}`}>Próxima ›</Link>
        <form action={levarParaLista}>
          <input type="hidden" name="de" value={datas[0]} /><input type="hidden" name="ate" value={datas[6]} />
          <button className="botao"><Icone nome="compras" tamanho={18} />Levar ingredientes à lista</button>
        </form>
      </div>

      {datas.map((d) => {
        const doDia = refeicoes.filter((r) => r.data === d);
        const est = estimativaDoDia(doDia.filter((r) => r.receita_id && porId.has(r.receita_id)).map((r) => ({ receitaId: r.receita_id!, porcoes: Number(r.porcoes ?? 1) })), porId, semEstimativa);
        return (
          <section key={d} className="card" aria-label={DIA.format(new Date(d + "T12:00:00"))}>
            <h2 className="card-titulo">{DIA.format(new Date(d + "T12:00:00"))}</h2>
            {!doDia.length && <p className="card-apoio">Nada planejado.</p>}
            <ul className="biblioteca-lista">
              {doDia.map((r) => {
                const rec = r.receita_id ? porId.get(r.receita_id) : undefined;
                const alts = rec ? alternativas(candidatas, prefs, r.momento, rec.id) : [];
                return (
                  <li key={r.id}>
                    <p><strong>{r.horario?.slice(0, 5)} · {MOMENTOS[r.momento].rotulo}</strong>{r.familia_id && <> <span className="chip">família</span></>}{r.feita_em && <> <span className="chip ok">feita</span></>}</p>
                    <p>{rec ? <Link href={`/biblioteca/receitas/${rec.id}`}>{rec.titulo}</Link> : r.descricao ?? "Receita indisponível"}{r.porcoes ? ` · ${r.porcoes} porç.` : ""}</p>
                    <div className="linha-acoes">
                      <form action={atualizar}><input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="acao" value={r.feita_em ? "desfazer" : "feita"} /><button className="botao-texto">{r.feita_em ? "Desfazer" : "Marcar como feita"}</button>
                      </form>
                      {rec && (
                        <form action={atualizar} className="linha-acoes"><input type="hidden" name="id" value={r.id} />
                          <label className="sr-only" htmlFor={`p-${r.id}`}>Porções</label>
                          <input id={`p-${r.id}`} name="porcoes" className="campo" style={{ width: 72 }} inputMode="decimal" defaultValue={String(r.porcoes ?? 1)} />
                          <input type="hidden" name="acao" value="porcoes" /><button className="botao-texto">Ajustar</button>
                        </form>
                      )}
                      {alts.length > 0 && (
                        <form action={atualizar} className="linha-acoes"><input type="hidden" name="id" value={r.id} />
                          <label className="sr-only" htmlFor={`t-${r.id}`}>Trocar por</label>
                          <select id={`t-${r.id}`} name="receita" className="campo">{alts.map((a) => <option key={a.id} value={a.id}>{a.titulo}</option>)}</select>
                          <input type="hidden" name="acao" value="trocar" /><button className="botao-texto">Trocar</button>
                        </form>
                      )}
                      <form action={atualizar}><input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="acao" value="remover" /><button className="botao-texto" aria-label="Remover refeição"><Icone nome="lixeira" tamanho={18} /></button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
            {est && doDia.some((r) => r.receita_id) && (
              <p className="dica">Estimativa do dia (aproximação, não prescrição): {Math.round(est.totais.energia_kcal ?? 0)} kcal · proteínas {Math.round(est.totais.proteina_g ?? 0)} g{est.parcial.length ? " · parcial" : ""}</p>
            )}
          </section>
        );
      })}

      <details className="card">
        <summary>Adicionar refeição</summary>
        <form action={adicionar}>
          <div className="form-linha">
            <p><label htmlFor="data">Dia</label><input id="data" name="data" type="date" className="campo" defaultValue={datas[0]} min={datas[0]} /></p>
            <p><label htmlFor="momento">Refeição</label>
              <select id="momento" name="momento" className="campo">{(Object.keys(MOMENTOS) as Momento[]).map((m) => <option key={m} value={m}>{MOMENTOS[m].rotulo}</option>)}</select></p>
            <p><label htmlFor="horario">Horário</label><input id="horario" name="horario" type="time" className="campo" /></p>
          </div>
          <p><label htmlFor="receita">Receita da biblioteca</label>
            <select id="receita" name="receita" className="campo"><option value="">Nenhuma (escrever abaixo)</option>
              {candidatas.filter((c) => c.itens.length).map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}</select></p>
          <p><label htmlFor="descricao">Ou descreva (lanche, sobremesa, refeição fora)</label><input id="descricao" name="descricao" className="campo" maxLength={200} /></p>
          {ctx.familiaId && ctx.perfil.tipo === "eu" && <p><label><input type="checkbox" name="familia" /> Refeição da família</label></p>}
          <button className="botao">Adicionar</button>
        </form>
      </details>

      {!semEstimativa && <p className="dica">{METODOLOGIA_NUTRICIONAL}</p>}
      <div className="grade-cards">
        <Link className="card" href="/biblioteca/alimentos"><span className="card-titulo"><Icone nome="alimentacao" tamanho={20} />Biblioteca de alimentos</span></Link>
        <Link className="card" href="/biblioteca/receitas"><span className="card-titulo"><Icone nome="biblioteca" tamanho={20} />Receitas</span></Link>
        <Link className="card" href="/estoque"><span className="card-titulo"><Icone nome="habito" tamanho={20} />Geladeira e despensa</span></Link>
        <Link className="card" href="/compras"><span className="card-titulo"><Icone nome="compras" tamanho={20} />Lista de compras</span></Link>
      </div>
    </main>
  );
}

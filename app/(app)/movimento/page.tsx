import Link from "next/link";
import { Icone } from "@/components/Icone";
import { SeletorPerfil } from "@/components/SeletorPerfil";
import { isoData } from "@/lib/compras";
import { contexto } from "@/lib/contexto";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { ATIVIDADES_MET, AVISO_GASTO, DIVISOES, frequenciaSemanal, gastoAproximado } from "@/lib/treino";
import { apagarAtividade, criarTreino, registrarAtividade } from "./acoes";

export const metadata = { title: "Movimento" };

const INTENSIDADE = { nenhuma: "suspenso até avaliação profissional", leve: "leve", moderada: "até moderada", livre: "conforme sua experiência" };

export default async function Page() {
  const ctx = await contexto();
  const hoje = hojeEmSaoPaulo();
  const [{ data: treinos }, { data: atividades }, { data: sessoes }] = await Promise.all([
    ctx.supabase.from("treinos").select("id, nome, local, divisao, treino_exercicios(count)").eq(ctx.filtroPerfil[0], ctx.filtroPerfil[1]).eq("ativo", true).order("criado_em"),
    ctx.supabase.from("atividades").select("id, tipo, data, horario, duracao_min, distancia_km, intensidade, observacao").eq(ctx.filtroPerfil[0], ctx.filtroPerfil[1]).order("data", { ascending: false }).limit(30),
    ctx.supabase.from("sessoes_treino").select("data").eq(ctx.filtroPerfil[0], ctx.filtroPerfil[1]).order("data", { ascending: false }).limit(60),
  ]);
  const r = ctx.resultado;
  const peso = Number(ctx.avaliacao?.respostas.peso_kg ?? (ctx.perfil.tipo === "eu" ? ctx.perfilProprio?.peso_kg : null)) || null;
  const semGasto = r.bloqueios.includes("estimativa_calorica");
  const freq = frequenciaSemanal([...(atividades ?? []).map((a) => a.data), ...(sessoes ?? []).map((s) => s.data)], hoje);

  return (
    <main>
      <h1>Movimento · {ctx.nomePerfil.split(" ")[0]}</h1>
      <SeletorPerfil perfil={ctx.perfil} dependentes={ctx.dependentes} />
      {!ctx.avaliacao && <p className="alerta">Faça a <Link href="/avaliacao">avaliação</Link> para o app conhecer limitações, dores e equipamentos. Até lá, as sugestões são moderadas.</p>}
      {r.alertas.map((a) => <p key={a} className="alerta" role="note">{a}</p>)}
      <p className="dica">Intensidade sugerida: <strong>{INTENSIDADE[r.intensidadeMax]}</strong> · Dias ativos nos últimos 7: <strong>{freq}</strong></p>

      <section className="card" aria-labelledby="h-treinos">
        <h2 id="h-treinos" className="card-titulo">Treinos</h2>
        {treinos?.length ? (
          <ul className="lista-links">{treinos.map((t) => (
            <li key={t.id}><Link href={`/movimento/treino/${t.id}`}><Icone nome="movimento" />{t.nome}
              <span className="card-apoio">{DIVISOES[t.divisao as keyof typeof DIVISOES].rotulo.split(" ·")[0]} · {t.local} · {(t.treino_exercicios as { count: number }[])[0]?.count ?? 0} exercícios</span>
              <Icone nome="seta" tamanho={18} className="seta" /></Link></li>))}</ul>
        ) : <p className="card-apoio">Nenhum treino ainda.</p>}
        {r.bloqueios.includes("exercicio") ? (
          <p className="alerta">Montagem de treino suspensa até avaliação profissional.</p>
        ) : (
          <details>
            <summary>Montar treino com a biblioteca</summary>
            <form action={criarTreino}>
              <p><label htmlFor="nome-t">Nome (opcional)</label><input id="nome-t" name="nome" className="campo" maxLength={80} /></p>
              <div className="form-linha">
                <p><label htmlFor="local-t">Onde</label><select id="local-t" name="local" className="campo"><option value="casa">Em casa</option><option value="academia">Academia</option><option value="ar_livre">Ao ar livre</option></select></p>
                <p><label htmlFor="div-t">Divisão</label><select id="div-t" name="divisao" className="campo">{Object.entries(DIVISOES).map(([k, d]) => <option key={k} value={k}>{d.rotulo}</option>)}</select></p>
              </div>
              <p className="dica">Usa só exercícios compatíveis com seus equipamentos (da avaliação), sem carregar regiões com dor persistente, com séries e repetições conservadoras.</p>
              <button className="botao">Montar</button>
            </form>
          </details>
        )}
      </section>

      <section className="card" aria-labelledby="h-ativ">
        <h2 id="h-ativ" className="card-titulo">Esportes e atividades</h2>
        <details>
          <summary>Registrar atividade</summary>
          <form action={registrarAtividade}>
            <div className="form-linha">
              <p><label htmlFor="tipo-a">Atividade</label><select id="tipo-a" name="tipo" className="campo">{Object.entries(ATIVIDADES_MET).map(([k, a]) => <option key={k} value={k}>{a.rotulo}</option>)}</select></p>
              <p><label htmlFor="data-a">Data</label><input id="data-a" name="data" type="date" className="campo" defaultValue={isoData(hoje)} /></p>
              <p><label htmlFor="hora-a">Horário</label><input id="hora-a" name="horario" type="time" className="campo" /></p>
            </div>
            <div className="form-linha">
              <p><label htmlFor="dur-a">Duração (min)</label><input id="dur-a" name="duracao" className="campo" inputMode="numeric" required /></p>
              <p><label htmlFor="dist-a">Distância (km)</label><input id="dist-a" name="distancia" className="campo" inputMode="decimal" /></p>
              <p><label htmlFor="int-a">Intensidade percebida (1–10)</label><input id="int-a" name="intensidade" className="campo" inputMode="numeric" /></p>
            </div>
            <p><label htmlFor="obs-a">Observações</label><input id="obs-a" name="observacao" className="campo" maxLength={300} /></p>
            <button className="botao">Registrar</button>
          </form>
        </details>
        {atividades?.length ? (
          <ul className="biblioteca-lista">{atividades.map((a) => {
            const g = gastoAproximado(a.tipo, a.duracao_min, peso, semGasto);
            return (
              <li key={a.id}>
                <p><strong>{ATIVIDADES_MET[a.tipo]?.rotulo ?? a.tipo}</strong> · {a.data.split("-").reverse().join("/")}{a.horario ? ` ${a.horario.slice(0, 5)}` : ""}</p>
                <p className="dica">{a.duracao_min} min{a.distancia_km ? ` · ${String(a.distancia_km).replace(".", ",")} km` : ""}{a.intensidade ? ` · intensidade ${a.intensidade}/10` : ""}{g !== null ? ` · ~${g} kcal (aproximação)` : ""}{a.observacao ? ` · ${a.observacao}` : ""}</p>
                <form action={apagarAtividade}><input type="hidden" name="id" value={a.id} /><button className="botao-texto">Apagar</button></form>
              </li>
            );
          })}</ul>
        ) : <p className="card-apoio">Nenhuma atividade registrada.</p>}
        {!semGasto && <p className="dica">{AVISO_GASTO}{!peso && " Informe o peso na avaliação para ver a estimativa."}</p>}
      </section>

      <div className="grade-cards">
        <Link className="card" href="/movimento/mobilidade"><span className="card-titulo"><Icone nome="movimento" tamanho={20} />Mobilidade, posições e postura</span></Link>
        <Link className="card" href="/biblioteca/exercicios"><span className="card-titulo"><Icone nome="biblioteca" tamanho={20} />Biblioteca de exercícios</span></Link>
      </div>
    </main>
  );
}

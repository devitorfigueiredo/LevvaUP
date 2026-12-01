import Link from "next/link";
import { notFound } from "next/navigation";
import { Foto, urlMidia, type Midia } from "@/app/(app)/biblioteca/comuns";
import { contexto } from "@/lib/contexto";
import { DIVISOES, exerciciosPermitidos, sugerirProgressao, type Divisao } from "@/lib/treino";
import { carregarExercicios, equipamentosDaAvaliacao } from "@/lib/treinoDados";
import { adicionarExercicio, apagarTreino, editarExercicio, registrarSessao } from "../../acoes";
import { Cronometro } from "./Cronometro";

export const metadata = { title: "Treino" };

type TE = {
  id: string; series: number; repeticoes: number; carga_kg: number | null; intervalo_s: number;
  exercicios: { id: string; nome: string; status: string; inicio: Midia; fim: Midia } | null;
};

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ registrado?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const ctx = await contexto();
  const [{ data: t }, { data: itensDb }, { data: sessoes }] = await Promise.all([
    ctx.supabase.from("treinos").select("id, nome, local, divisao").eq("id", id).maybeSingle(),
    ctx.supabase.from("treino_exercicios").select("id, series, repeticoes, carga_kg, intervalo_s, exercicios(id, nome, status, inicio:midias!midia_inicio_id(caminho, descricao_alt, tipo), fim:midias!midia_fim_id(caminho, descricao_alt, tipo))").eq("treino_id", id).order("ordem"),
    ctx.supabase.from("sessoes_treino").select("id, data, esforco, desconforto, desconforto_local, sessao_series(exercicio_id, serie, repeticoes, carga_kg)").eq("treino_id", id).order("criado_em", { ascending: false }).limit(10),
  ]);
  if (!t) notFound();
  const itens = (itensDb ?? []) as unknown as TE[];
  const r = ctx.resultado;
  const biblioteca = await carregarExercicios(ctx.supabase);
  const possiveis = exerciciosPermitidos(biblioteca, {
    divisao: t.divisao as Divisao, regioesComDor: r.regioesComDor, intensidade: r.intensidadeMax,
    equipamentos: t.local === "academia" ? biblioteca.flatMap((e) => e.equipamentos) : equipamentosDaAvaliacao(ctx.avaliacao?.respostas.equipamentos),
  });
  const ultima = sessoes?.[0];

  return (
    <main>
      <p><Link href="/movimento">‹ Movimento</Link></p>
      <h1>{t.nome}</h1>
      <p className="dica">{DIVISOES[t.divisao as Divisao].rotulo} · {t.local}</p>
      {sp.registrado && <p role="status">Sessão registrada.</p>}
      {r.alertas.map((a) => <p key={a} className="alerta" role="note">{a}</p>)}
      {r.bloqueios.includes("exercicio") && <p className="alerta">Exercícios suspensos até avaliação profissional.</p>}

      {itens.map((i) => {
        const e = i.exercicios;
        if (!e) return <section key={i.id} className="card"><p className="card-apoio">Exercício indisponível (fora da biblioteca publicada).</p></section>;
        const feitas = (ultima?.sessao_series ?? []).filter((s) => s.exercicio_id === e.id).map((s) => ({ repeticoes: s.repeticoes, carga_kg: s.carga_kg === null ? null : Number(s.carga_kg) }));
        const sug = ultima && feitas.length ? sugerirProgressao({ series: i.series, repeticoes: i.repeticoes, carga_kg: i.carga_kg === null ? null : Number(i.carga_kg) }, feitas, ultima.esforco, ultima.desconforto, r.intensidadeMax) : null;
        const alternativas = possiveis.filter((x) => x.id !== e.id);
        return (
          <section key={i.id} className="card">
            <h2 className="card-titulo"><Link href={`/biblioteca/exercicios/${e.id}`}>{e.nome}</Link> {e.status !== "publicado" && <span className="chip aviso">prévia · não revisado</span>}</h2>
            <div className="grade-fotos">
              <figure><Foto url={urlMidia(ctx.supabase, e.inicio)} alt={e.inicio?.descricao_alt ?? ""} icone="movimento" /><figcaption>Posição inicial</figcaption></figure>
              <figure><Foto url={urlMidia(ctx.supabase, e.fim)} alt={e.fim?.descricao_alt ?? ""} icone="movimento" /><figcaption>Posição final</figcaption></figure>
            </div>
            <p>{i.series} × {i.repeticoes}{i.carga_kg ? ` · ${String(i.carga_kg).replace(".", ",")} kg` : ""} <Cronometro segundos={i.intervalo_s} /></p>
            {sug && <p className={sug.acao === "pausar" ? "alerta" : "dica"}>{sug.texto}</p>}
            <details>
              <summary>Ajustar / substituir</summary>
              <form action={editarExercicio} className="form-linha">
                <input type="hidden" name="id" value={i.id} /><input type="hidden" name="acao" value="salvar" />
                <p><label htmlFor={`s-${i.id}`}>Séries</label><input id={`s-${i.id}`} name="series" className="campo" inputMode="numeric" defaultValue={i.series} /></p>
                <p><label htmlFor={`r-${i.id}`}>Repetições</label><input id={`r-${i.id}`} name="repeticoes" className="campo" inputMode="numeric" defaultValue={sug?.repeticoes ?? i.repeticoes} /></p>
                <p><label htmlFor={`c-${i.id}`}>Carga (kg)</label><input id={`c-${i.id}`} name="carga" className="campo" inputMode="decimal" defaultValue={sug?.carga_kg ?? i.carga_kg ?? ""} /></p>
                <p><label htmlFor={`i-${i.id}`}>Intervalo (s)</label><input id={`i-${i.id}`} name="intervalo" className="campo" inputMode="numeric" defaultValue={i.intervalo_s} /></p>
                <p><button className="botao botao-sec">Salvar</button></p>
              </form>
              {alternativas.length > 0 && (
                <form action={editarExercicio} className="linha-acoes">
                  <input type="hidden" name="id" value={i.id} /><input type="hidden" name="acao" value="substituir" />
                  <label className="sr-only" htmlFor={`sub-${i.id}`}>Substituir por</label>
                  <select id={`sub-${i.id}`} name="exercicio" className="campo">{alternativas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}</select>
                  <button className="botao-texto">Substituir</button>
                </form>
              )}
              <form action={editarExercicio}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="acao" value="remover" /><button className="botao-texto">Remover do treino</button></form>
            </details>
          </section>
        );
      })}
      {!itens.length && <p className="card-apoio">Nenhum exercício compatível na biblioteca publicada ainda. Os exercícios aparecem depois da revisão profissional.</p>}

      {possiveis.length > 0 && (
        <form action={adicionarExercicio} className="linha-acoes">
          <input type="hidden" name="treino" value={t.id} />
          <label className="sr-only" htmlFor="add-ex">Adicionar exercício</label>
          <select id="add-ex" name="exercicio" className="campo">{possiveis.map((p) => <option key={p.id} value={p.id}>{p.nome}{p.publicado ? "" : " (prévia)"}</option>)}</select>
          <button className="botao botao-sec">Adicionar exercício</button>
        </form>
      )}

      {itens.some((i) => i.exercicios) && !r.bloqueios.includes("exercicio") && (
        <details className="card">
          <summary>Registrar sessão de hoje</summary>
          <form action={registrarSessao}>
            <input type="hidden" name="treino" value={t.id} />
            {itens.filter((i) => i.exercicios).map((i) => (
              <fieldset key={i.id} className="form-linha" style={{ border: 0, padding: 0 }}>
                <legend><strong>{i.exercicios!.nome}</strong></legend>
                {Array.from({ length: i.series }, (_, k) => (
                  <p key={k}>
                    <label htmlFor={`r:${i.id}:${k}`}>Série {k + 1}: reps</label>
                    <input id={`r:${i.id}:${k}`} name={`r:${i.exercicios!.id}:${k + 1}`} className="campo" inputMode="numeric" placeholder={String(i.repeticoes)} />
                    <label htmlFor={`c:${i.id}:${k}`} className="sr-only">Série {k + 1}: carga</label>
                    <input id={`c:${i.id}:${k}`} name={`c:${i.exercicios!.id}:${k + 1}`} className="campo" inputMode="decimal" placeholder={i.carga_kg ? `${i.carga_kg} kg` : "kg"} />
                  </p>
                ))}
              </fieldset>
            ))}
            <div className="form-linha">
              <p><label htmlFor="dur">Duração (min)</label><input id="dur" name="duracao" className="campo" inputMode="numeric" /></p>
              <p><label htmlFor="esf">Esforço percebido (1–10)</label><input id="esf" name="esforco" className="campo" inputMode="numeric" /></p>
              <p><label htmlFor="desc">Desconforto (0–10)</label><input id="desc" name="desconforto" className="campo" inputMode="numeric" /></p>
              <p><label htmlFor="dl">Onde (se houve)</label><input id="dl" name="desconforto_local" className="campo" maxLength={80} /></p>
            </div>
            <p><label htmlFor="obs">Observações</label><input id="obs" name="observacao" className="campo" maxLength={300} /></p>
            <button className="botao">Salvar sessão</button>
          </form>
        </details>
      )}

      {sessoes && sessoes.length > 0 && (
        <section className="card"><h2 className="card-titulo">Histórico</h2>
          <ul>{sessoes.map((s) => (
            <li key={s.id}>{s.data.split("-").reverse().join("/")} · {s.sessao_series.length} séries{s.esforco ? ` · esforço ${s.esforco}/10` : ""}{s.desconforto ? ` · desconforto ${s.desconforto}/10${s.desconforto_local ? ` (${s.desconforto_local})` : ""}` : ""}
              {" · carga total "}{s.sessao_series.reduce((x, y) => x + y.repeticoes * Number(y.carga_kg ?? 0), 0).toLocaleString("pt-BR")} kg</li>))}</ul>
        </section>
      )}
      <form action={apagarTreino}><input type="hidden" name="treino" value={t.id} /><button className="botao-texto">Apagar treino</button></form>
    </main>
  );
}

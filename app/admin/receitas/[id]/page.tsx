import Link from "next/link";
import { notFound } from "next/navigation";
import { alergenicosSugeridos, montarPrevia } from "@/lib/editores";
import { faltando, porSlug } from "@/lib/painel";
import { paraExibir } from "@/lib/unidades";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BlocoFluxo, BlocoVersoes } from "../../blocos";
import { opcoesFk } from "../../dados";
import { FormEntidade } from "../../form";
import { adicionarItem, aplicarAlergenicos, atualizarItem, removerItem } from "../acoes";
import { carregarItens } from "../dados";

export const metadata = { title: "Editar receita" };

type SP = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const { id } = await params;
  const cfg = porSlug("receitas")!;
  const sp = await searchParams;
  const novo = id === "novo";
  if (!novo && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();

  let row: Record<string, unknown> = {};
  if (!novo) {
    const { data, error } = await supabase.from("receitas").select("*").eq("id", id).maybeSingle();
    if (error) return <main><h1>Receitas</h1><p className="erro" role="alert">Não foi possível carregar: {error.message}</p></main>;
    if (!data) notFound();
    row = data;
  }
  const fks = cfg.campos.filter((c) => c.tipo === "fk");
  const listas = await Promise.all(fks.map((c) => opcoesFk(supabase, c)));
  const opcoes = Object.fromEntries(fks.map((c, i) => [c.col, listas[i]]));

  const busca = (um(sp.busca) ?? "").trim().slice(0, 100);
  const [it, achados, versoes] = novo ? [null, null, null] : await Promise.all([
    carregarItens(supabase, id),
    busca ? supabase.from("alimentos").select("id, nome, estado, preparo, status").ilike("nome", `%${busca.replace(/[\\%_]/g, (c) => `\\${c}`)}%`).order("nome").limit(20) : null,
    supabase.from("conteudo_versoes").select("id, autor, criado_em").eq("tabela", "receitas").eq("registro_id", id).order("criado_em", { ascending: false }).limit(30),
  ]);
  const itens = it?.itens ?? [];
  const previa = it && !it.erro ? montarPrevia(itens, Number(row.porcoes) || 1) : null;
  const sug = alergenicosSugeridos(itens);
  const msg = um(sp.msg);
  const erro = um(sp.erro);
  const falta = novo ? [] : faltando(cfg, row);
  const eu = user?.id ?? "";
  const salvos = row.alergenicos as string[] | null | undefined;

  return (
    <main>
      <p><Link href="/admin/receitas">← Receitas</Link></p>
      <h1>{novo ? "Nova receita" : "Editar receita"}</h1>
      {msg && <p role="status">{msg}</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}

      {!novo && <BlocoFluxo cfg={cfg} id={id} row={row} eu={eu} />}
      {falta.length > 0 && <p className="admin-aviso" role="note"><strong>Incompleto:</strong> falta {falta.join(", ")}.</p>}

      <section className="cartao">
        <FormEntidade slug="receitas" id={novo ? null : id} campos={cfg.campos} valores={row} opcoes={opcoes} />
      </section>

      {!novo && (
        <>
          <section className="cartao" id="ingredientes" aria-labelledby="h-ing">
            <h2 id="h-ing">Ingredientes</h2>
            {it?.erro && <p className="erro" role="alert">Não foi possível carregar os ingredientes: {it.erro}</p>}
            {!it?.erro && itens.length === 0 && <p>Nenhum ingrediente ainda. Busque um alimento abaixo.</p>}
            {itens.map((i) => (
              <form key={i.id} action={atualizarItem.bind(null, id, i.id)} className="admin-acoes" style={{ alignItems: "end" }}>
                <div style={{ flex: "2 1 200px" }}>
                  <strong>{i.nome}</strong>
                  {i.status !== "publicado" && <span className="admin-aviso" role="note" style={{ display: "block", margin: "4px 0 0" }}>Não está publicado: não aparecerá para os usuários até ser publicado.</span>}
                </div>
                <div><label htmlFor={`g-${i.id}`}>Gramas</label><input id={`g-${i.id}`} name="gramas" className="campo" inputMode="decimal" defaultValue={String(i.gramas).replace(".", ",")} /></div>
                <div><label htmlFor={`m-${i.id}`}>Medida caseira</label><input id={`m-${i.id}`} name="medida_caseira" className="campo" defaultValue={i.medida_caseira ?? ""} placeholder="ex.: 1 xícara" /></div>
                <button className="botao-sec">Salvar</button>
                <button className="botao-perigo" formAction={removerItem.bind(null, id, i.id)}>Remover</button>
              </form>
            ))}

            <h3>Adicionar da biblioteca de alimentos</h3>
            <form method="get" role="search" className="admin-filtros">
              <div><label htmlFor="busca">Buscar alimento</label><input id="busca" name="busca" className="campo" defaultValue={busca} /></div>
              <button className="botao">Buscar</button>
            </form>
            {achados?.error && <p className="erro" role="alert">Não foi possível buscar: {achados.error.message}</p>}
            {busca && achados && !achados.error && achados.data.length === 0 && <p>Nenhum alimento encontrado.</p>}
            {achados?.data?.map((a) => (
              <form key={a.id} action={adicionarItem.bind(null, id)} className="admin-acoes" style={{ alignItems: "end" }}>
                <input type="hidden" name="alimento_id" value={a.id} />
                <div style={{ flex: "2 1 200px" }}>
                  {a.nome}{[a.estado, a.preparo].filter(Boolean).length ? ` (${[a.estado, a.preparo].filter(Boolean).join(", ")})` : ""}
                  {a.status !== "publicado" && <span className="card-apoio"> · {a.status}</span>}
                </div>
                <div><label htmlFor={`ng-${a.id}`}>Gramas</label><input id={`ng-${a.id}`} name="gramas" className="campo" inputMode="decimal" required /></div>
                <div><label htmlFor={`nm-${a.id}`}>Medida caseira</label><input id={`nm-${a.id}`} name="medida_caseira" className="campo" /></div>
                <button className="botao">Adicionar</button>
              </form>
            ))}
          </section>

          <section className="cartao" aria-labelledby="h-alerg">
            <h2 id="h-alerg">Alergênicos</h2>
            <p>Sugestão a partir dos alimentos: <strong>{sug.lista.length ? sug.lista.join(", ") : itens.length ? "nenhum informado" : "—"}</strong></p>
            {sug.faltam.length > 0 && <p className="admin-aviso" role="note">Alergênicos indisponíveis para: {sug.faltam.join(", ")}. A sugestão pode estar incompleta.</p>}
            <p className="card-apoio">Gravado na receita: {salvos === null || salvos === undefined ? "indisponível" : salvos.length ? salvos.join(", ") : "nenhum"}. Edite no formulário acima.</p>
            <form action={aplicarAlergenicos.bind(null, id)}><button className="botao-sec" disabled={itens.length === 0}>Usar a sugestão</button></form>
          </section>

          <section className="cartao" aria-labelledby="h-prev">
            <h2 id="h-prev">Prévia nutricional</h2>
            {!previa ? <p>Indisponível.</p> : (
              <>
                {previa.avisos.map((a) => <p key={a} className="admin-aviso" role="note">{a}</p>)}
                <div className="admin-rolagem">
                  <table className="admin-tabela">
                    <thead><tr><th scope="col">Nutriente</th><th scope="col">Receita toda</th><th scope="col">Por porção ({String(row.porcoes)})</th><th scope="col">Situação</th></tr></thead>
                    <tbody>
                      {previa.linhas.map((l) => (
                        <tr key={l.chave}>
                          <th scope="row">{l.rotulo} ({l.unidade})</th>
                          <td>{paraExibir(l.receita)}{l.parcial && " *"}</td>
                          <td>{paraExibir(l.porcao)}{l.parcial && " *"}</td>
                          <td>{l.parcial ?? (l.receita === null ? "indisponível" : "completo")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="card-apoio">Valores calculados a partir da biblioteca de alimentos (por 100 g). * parcial: o total não inclui os ingredientes sem valor e não é o valor real.</p>
              </>
            )}
          </section>

          {versoes && <BlocoVersoes cfg={cfg} id={id} versoes={versoes} eu={eu} />}
        </>
      )}
    </main>
  );
}

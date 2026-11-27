import Link from "next/link";
import { notFound } from "next/navigation";
import { AVISO_EXERCICIO } from "@/lib/editores";
import { faltando, porSlug } from "@/lib/painel";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BlocoFluxo, BlocoVersoes } from "../../blocos";
import { opcoesFk, opcoesMidia, type Opcao } from "../../dados";
import { FormEntidade } from "../../form";
import { salvarLigacoes } from "../acoes";

export const metadata = { title: "Editar exercício" };

type SP = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const { id } = await params;
  const cfg = porSlug("exercicios")!;
  const sp = await searchParams;
  const novo = id === "novo";
  if (!novo && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();

  let row: Record<string, unknown> = { revisao_profissional: "pendente" };
  if (!novo) {
    const { data, error } = await supabase.from("exercicios").select("*").eq("id", id).maybeSingle();
    if (error) return <main><h1>Exercícios</h1><p className="erro" role="alert">Não foi possível carregar: {error.message}</p></main>;
    if (!data) notFound();
    row = data;
  }
  const fks = cfg.campos.filter((c) => c.tipo === "fk");
  const [listas, midias] = await Promise.all([Promise.all(fks.map((c) => opcoesFk(supabase, c))), opcoesMidia(supabase)]);
  const opcoes: Record<string, Opcao[]> = Object.fromEntries(fks.map((c, i) => [c.col, listas[i]]));
  for (const c of cfg.campos.filter((c) => c.tipo === "midia")) opcoes[c.col] = midias;

  const [grupos, equips, todos, lg, le, la, versoes] = novo ? [] : await Promise.all([
    supabase.from("grupos_musculares").select("id, nome").order("ordem"),
    supabase.from("equipamentos").select("id, nome").order("ordem"),
    supabase.from("exercicios").select("id, nome").neq("id", id).order("nome").limit(500),
    supabase.from("exercicio_grupos").select("grupo_id, principal").eq("exercicio_id", id),
    supabase.from("exercicio_equipamentos").select("equipamento_id").eq("exercicio_id", id),
    supabase.from("exercicio_alternativas").select("alternativa_id").eq("exercicio_id", id),
    supabase.from("conteudo_versoes").select("id, autor, criado_em").eq("tabela", "exercicios").eq("registro_id", id).order("criado_em", { ascending: false }).limit(30),
  ]);
  const msg = um(sp.msg);
  const erro = um(sp.erro);
  const falta = novo ? [] : faltando(cfg, row);
  const eu = user?.id ?? "";
  const principal = lg?.data?.find((g) => g.principal)?.grupo_id ?? "";
  const sec = new Set((lg?.data ?? []).filter((g) => !g.principal).map((g) => g.grupo_id));
  const eqs = new Set((le?.data ?? []).map((e) => e.equipamento_id));
  const alts = new Set((la?.data ?? []).map((a) => a.alternativa_id));
  const falhaLig = [grupos, equips, todos, lg, le, la].find((r) => r?.error)?.error;

  return (
    <main>
      <p><Link href="/admin/exercicios">← Exercícios</Link></p>
      <h1>{novo ? "Novo exercício" : "Editar exercício"}</h1>
      {msg && <p role="status">{msg}</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <p className="admin-aviso" role="note"><strong>Atenção:</strong> {AVISO_EXERCICIO}</p>

      {!novo && <BlocoFluxo cfg={cfg} id={id} row={row} eu={eu} />}
      {falta.length > 0 && <p className="admin-aviso" role="note"><strong>Incompleto:</strong> falta {falta.join(", ")}.</p>}

      <section className="cartao">
        <FormEntidade slug="exercicios" id={novo ? null : id} campos={cfg.campos} valores={row} opcoes={opcoes} />
        {midias.length === 0 && <p className="card-apoio">Nenhuma mídia na categoria Exercícios. Envie em Mídia para escolher aqui.</p>}
      </section>

      {!novo && (
        <section className="cartao" id="ligacoes" aria-labelledby="h-lig">
          <h2 id="h-lig">Grupos, equipamentos e alternativas</h2>
          {falhaLig ? <p className="erro" role="alert">Não foi possível carregar: {falhaLig.message}</p> : (
            <form action={salvarLigacoes.bind(null, id)} className="admin-form">
              <div className="campo-grupo">
                <label htmlFor="grupo_principal">Grupo muscular principal</label>
                <select id="grupo_principal" name="grupo_principal" className="campo" defaultValue={principal}>
                  <option value="">Nenhum</option>
                  {grupos?.data?.map((g) => <option key={g.id} value={g.id}>{g.nome}</option>)}
                </select>
              </div>
              <Marcas titulo="Grupos secundários" nome="grupo" itens={grupos?.data ?? []} marcados={sec} />
              <Marcas titulo="Equipamentos" nome="equipamento" itens={equips?.data ?? []} marcados={eqs} />
              <Marcas titulo="Alternativas (outros exercícios)" nome="alternativa" itens={todos?.data ?? []} marcados={alts} />
              <p className="card-apoio">Estas ligações não têm histórico de versões. Se o exercício estiver publicado, salvar o devolve para revisão.</p>
              <button className="botao">Salvar ligações</button>
            </form>
          )}
        </section>
      )}

      {versoes && <BlocoVersoes cfg={cfg} id={id} versoes={versoes} eu={eu} />}
    </main>
  );
}

function Marcas({ titulo, nome, itens, marcados }: { titulo: string; nome: string; itens: { id: string; nome: string }[]; marcados: Set<string> }) {
  return (
    <fieldset className="campo-grupo">
      <legend>{titulo}</legend>
      {itens.length === 0 && <p className="card-apoio">Nada cadastrado.</p>}
      {itens.map((i) => (
        <p key={i.id} style={{ margin: "4px 0" }}>
          <input type="checkbox" id={`${nome}-${i.id}`} name={nome} value={i.id} defaultChecked={marcados.has(i.id)} />{" "}
          <label htmlFor={`${nome}-${i.id}`}>{i.nome}</label>
        </p>
      ))}
    </fieldset>
  );
}

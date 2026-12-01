import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EstadoVazio } from "@/components/EstadoVazio";
import { Icone, type NomeIcone } from "@/components/Icone";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { urlDaFoto } from "@/lib/fotoUrl";
import { COOKIE_PERFIL, horaEmSaoPaulo, resolverPerfil, saudacao, semanaAtual } from "@/lib/perfilSelecionado";
import { clienteServidor } from "@/lib/supabase/servidor";
import { escolherPerfil } from "./acoes";
import { MOMENTOS, type Momento } from "@/lib/cardapio";
import { isoData } from "@/lib/compras";
import { contexto } from "@/lib/contexto";
import { ATIVIDADES_MET } from "@/lib/treino";

export const metadata = { title: "Hoje" };

const SECOES: { icone: NomeIcone; titulo: string; vazio: string; modulo: string; largo?: boolean }[] = [
  { icone: "agua", titulo: "Hidratação", vazio: "Ainda sem registros de água", modulo: "Chega na E4 · M18" },
  { icone: "habito", titulo: "Hábitos", vazio: "Ainda sem hábitos acompanhados", modulo: "Chega na E4 · M18" },
  { icone: "evolucao", titulo: "Evolução", vazio: "Ainda sem registros para mostrar", modulo: "Chega na E4 · M21" },
];

const BIBLIOTECAS = [
  { href: "/biblioteca/alimentos", rotulo: "Alimentos" },
  { href: "/biblioteca/receitas", rotulo: "Receitas" },
  { href: "/biblioteca/exercicios", rotulo: "Exercícios" },
];

function Cabecalho({ icone, id, titulo }: { icone: NomeIcone; id: string; titulo: string }) {
  return (
    <div className="card-cab"><Icone nome={icone} /><h2 id={id} className="card-titulo">{titulo}</h2></div>
  );
}

export default async function Page() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const [{ data: p }, { data: deps }, jar] = await Promise.all([
    supabase.from("profiles").select("nome, foto_path").eq("id", user.id).maybeSingle(),
    supabase.from("dependentes").select("id, nome").order("nome"),
    cookies(),
  ]);
  const dependentes = (deps ?? []) as { id: string; nome: string }[];
  const perfil = resolverPerfil(jar.get(COOKIE_PERFIL)?.value, dependentes);
  const nome = p?.nome ?? "";
  const primeiro = nome.trim().split(/\s+/)[0];
  // Do dependente nunca se mostra mais que o nome (nem foto).
  const foto = perfil.tipo === "eu" ? await urlDaFoto(supabase, user.id, !!p?.foto_path) : null;
  const semana = semanaAtual(hojeEmSaoPaulo());
  const inicial = (perfil.tipo === "eu" ? nome : perfil.nome).trim()[0]?.toUpperCase() ?? "?";
  // E3: plano do dia a partir dos dados reais (RLS decide o que este usuário vê).
  const ctx = await contexto();
  const hoje = isoData(hojeEmSaoPaulo());
  const [{ data: refs }, { data: treinos }, { data: ativs }, { data: listas }] = await Promise.all([
    (ctx.familiaId ? supabase.from("refeicoes").select("id, momento, horario, descricao, feita_em, receitas(titulo)").eq("data", hoje)
      .or(`${ctx.filtroPerfil[0]}.eq.${ctx.filtroPerfil[1]},familia_id.eq.${ctx.familiaId}`)
      : supabase.from("refeicoes").select("id, momento, horario, descricao, feita_em, receitas(titulo)").eq("data", hoje).eq(ctx.filtroPerfil[0], ctx.filtroPerfil[1])).order("horario"),
    supabase.from("treinos").select("id, nome").eq(ctx.filtroPerfil[0], ctx.filtroPerfil[1]).eq("ativo", true).limit(3),
    supabase.from("atividades").select("tipo, duracao_min").eq(ctx.filtroPerfil[0], ctx.filtroPerfil[1]).eq("data", hoje),
    supabase.from("listas_compras").select("id, nome").eq("status", "aberta").limit(3),
  ]);
  const refeicoes = (refs ?? []) as unknown as { id: string; momento: Momento; horario: string | null; descricao: string | null; feita_em: string | null; receitas: { titulo: string } | null }[];

  return (
    <main>
      <div className="hoje-topo">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="" width={56} height={56} style={{ borderRadius: "50%", objectFit: "cover" }} />
        ) : (
          <span aria-hidden="true" className="avatar" style={{ width: 56, height: 56 }}>{inicial}</span>
        )}
        <div>
          <h1>{perfil.tipo === "eu" ? `${saudacao(horaEmSaoPaulo())}, ${primeiro}` : perfil.nome}</h1>
          {perfil.tipo === "dependente" && <p>Perfil de dependente (você é responsável)</p>}
        </div>
      </div>

      {dependentes.length > 0 && (
        <form action={escolherPerfil} className="seletor-perfil" role="group" aria-label="Perfil exibido">
          <button name="perfil" value="eu" aria-pressed={perfil.tipo === "eu"}>Eu</button>
          {dependentes.map((d) => (
            <button key={d.id} name="perfil" value={d.id} aria-pressed={perfil.tipo === "dependente" && perfil.id === d.id}>{d.nome}</button>
          ))}
        </form>
      )}

      <div className="hoje-grade">
        <section className="card largo" aria-labelledby="h-plano">
          <Cabecalho icone="hoje" id="h-plano" titulo="Plano do dia" />
          {ctx.avaliacao ? (
            <p className="card-apoio">{refeicoes.length} refeição(ões) planejada(s) · {(ativs ?? []).length} atividade(s) registrada(s) hoje{ctx.resultado.alertas.length ? " · veja os cuidados na avaliação" : ""}</p>
          ) : <p className="card-apoio"><Link href="/avaliacao">Faça a avaliação</Link> para o app sugerir cardápio e treinos com segurança.</p>}
        </section>
        <section className="card" aria-labelledby="h-ref">
          <Cabecalho icone="alimentacao" id="h-ref" titulo="Refeições de hoje" />
          {refeicoes.length ? (
            <ul className="atalhos">{refeicoes.map((r) => (
              <li key={r.id}><Link href="/alimentacao">{r.horario?.slice(0, 5)} {MOMENTOS[r.momento].rotulo}: {r.receitas?.titulo ?? r.descricao}{r.feita_em ? " ✓" : ""}</Link></li>))}</ul>
          ) : <EstadoVazio icone="alimentacao" titulo="Nenhuma refeição planejada" texto="Gere um cardápio em Alimentação." />}
        </section>
        <section className="card" aria-labelledby="h-mov">
          <Cabecalho icone="movimento" id="h-mov" titulo="Atividades" />
          {treinos?.length || ativs?.length ? (
            <ul className="atalhos">
              {(treinos ?? []).map((t) => <li key={t.id}><Link href={`/movimento/treino/${t.id}`}>{t.nome} <Icone nome="seta" tamanho={18} /></Link></li>)}
              {(ativs ?? []).map((a, i) => <li key={i}><Link href="/movimento">Feito hoje: {ATIVIDADES_MET[a.tipo]?.rotulo ?? a.tipo}, {a.duracao_min} min</Link></li>)}
            </ul>
          ) : <EstadoVazio icone="movimento" titulo="Nenhuma atividade planejada" texto="Monte um treino em Movimento." />}
        </section>
        <section className="card" aria-labelledby="h-comp">
          <Cabecalho icone="compras" id="h-comp" titulo="Compras" />
          {listas?.length ? (
            <ul className="atalhos">{listas.map((l) => <li key={l.id}><Link href={`/compras/${l.id}`}>{l.nome} <Icone nome="seta" tamanho={18} /></Link></li>)}</ul>
          ) : <EstadoVazio icone="compras" titulo="Nenhuma lista aberta" texto="Crie uma lista em Compras." />}
        </section>
        {SECOES.map((s) => (
          <section key={s.titulo} className={`card${s.largo ? " largo" : ""}`} aria-labelledby={`h-${s.icone}`}>
            <Cabecalho icone={s.icone} id={`h-${s.icone}`} titulo={s.titulo} />
            <EstadoVazio icone={s.icone} titulo={s.vazio} texto={s.modulo} />
          </section>
        ))}

        <section className="card" aria-labelledby="h-bib">
          <Cabecalho icone="biblioteca" id="h-bib" titulo="Bibliotecas" />
          <ul className="atalhos">
            {BIBLIOTECAS.map((b) => (
              <li key={b.href}><Link href={b.href}>{b.rotulo} <Icone nome="seta" tamanho={18} /></Link></li>
            ))}
          </ul>
        </section>

        <section className="card" aria-labelledby="h-cal">
          <Cabecalho icone="calendario" id="h-cal" titulo="Esta semana" />
          <ol className="semana">
            {semana.map((d) => (
              <li key={d.rotulo} aria-current={d.hoje ? "date" : undefined}>
                <span>{d.rotulo}</span><strong>{d.dia}</strong>
              </li>
            ))}
          </ol>
          <p className="card-apoio">Sem compromissos</p>
        </section>
      </div>
    </main>
  );
}

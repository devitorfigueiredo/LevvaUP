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

export const metadata = { title: "Hoje" };

const SECOES: { icone: NomeIcone; titulo: string; vazio: string; modulo: string; largo?: boolean }[] = [
  { icone: "hoje", titulo: "Plano do dia", vazio: "Ainda sem plano para hoje", modulo: "Planejamento chega na E3 · M08", largo: true },
  { icone: "alimentacao", titulo: "Próximas refeições", vazio: "Nenhuma refeição planejada", modulo: "Chega na E3 · M08" },
  { icone: "movimento", titulo: "Próximas atividades", vazio: "Nenhuma atividade planejada", modulo: "Chega na E3 · M13–M15" },
  { icone: "agua", titulo: "Hidratação", vazio: "Ainda sem registros de água", modulo: "Chega na E4 · M18" },
  { icone: "habito", titulo: "Hábitos", vazio: "Ainda sem hábitos acompanhados", modulo: "Chega na E4 · M18" },
  { icone: "compras", titulo: "Compras", vazio: "Nenhuma lista de compras", modulo: "Chega na E3 · M10" },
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
          {perfil.tipo === "dependente" && <p>Perfil de dependente — os registros chegam nas próximas etapas</p>}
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

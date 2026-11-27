import { redirect } from "next/navigation";
import { hojeEmSaoPaulo, idadeEm } from "@/lib/idade";
import type { Dependente, Membro } from "@/lib/perfil";
import { clienteServidor } from "@/lib/supabase/servidor";
import {
  AdicionarResponsavel, AssumirDependente, CancelarConvite, Compartilhamento, FormConvidar, FormCriarFamilia,
  FormDependente, RemoverMembro, Sair,
} from "./componentes";

export const metadata = { title: "Família" };

export default async function Page() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const { data, error } = await supabase.rpc("membros_da_familia");
  if (error) return <main><h1>Família</h1><p className="erro" role="alert">Não foi possível carregar a família. Tente novamente.</p></main>;
  const membros = (data ?? []) as Membro[];

  if (!membros.length) {
    return (
      <main>
        <h1>Família</h1>
        <p>Crie uma família para convidar outros adultos e cuidar dos dependentes. Seu perfil continua privado até você decidir compartilhar.</p>
        <FormCriarFamilia />
      </main>
    );
  }

  const eu = membros.find((m) => m.user_id === user.id);
  const admin = eu?.papel === "admin";
  const agora = new Date().toISOString();
  const [fam, deps, resps, convs, orfs] = await Promise.all([
    supabase.from("familias").select("nome").maybeSingle(),
    supabase.from("dependentes").select("id, nome, nascimento").order("nome"),
    supabase.from("dependente_responsaveis").select("dependente_id, user_id"),
    admin
      ? supabase.from("convites").select("id, email, papel, expira_em").is("aceito_em", null).gt("expira_em", agora).order("criado_em")
      : Promise.resolve({ data: [], error: null }),
    admin ? supabase.rpc("dependentes_sem_responsavel") : Promise.resolve({ data: [], error: null }),
  ]);
  if (fam.error || deps.error || resps.error || convs.error || orfs.error) {
    return <main><h1>Família</h1><p className="erro" role="alert">Não foi possível carregar a família. Tente novamente.</p></main>;
  }
  const dependentes = (deps.data ?? []) as Pick<Dependente, "id" | "nome" | "nascimento">[];
  const responsaveis = (resps.data ?? []) as { dependente_id: string; user_id: string }[];
  const convites = (convs.data ?? []) as { id: string; email: string; papel: string; expira_em: string }[];
  const orfaos = (orfs.data ?? []) as { id: string; nome: string }[];
  const nomeDe = (id: string) => membros.find((m) => m.user_id === id)?.nome ?? "—";
  const hoje = hojeEmSaoPaulo();

  return (
    <main>
      <h1>{fam.data?.nome ?? "Família"}</h1>

      <section aria-labelledby="h-membros">
        <h2 id="h-membros">Membros</h2>
        <ul>
          {membros.map((m) => (
            <li key={m.user_id}>
              {m.nome} ({m.papel === "admin" ? "administrador" : "adulto"}){m.user_id === user.id && " — você"}
              {admin && m.user_id !== user.id && <RemoverMembro userId={m.user_id} nome={m.nome} />}
            </li>
          ))}
        </ul>
      </section>

      <Compartilhamento ligado={!!eu?.compartilha_perfil} />

      {admin && (
        <section aria-labelledby="h-convidar">
          <h2 id="h-convidar">Convidar</h2>
          <FormConvidar />
          {convites.length > 0 && (
            <>
              <h3>Convites pendentes</h3>
              <ul>
                {convites.map((c) => (
                  <li key={c.id}>{c.email} ({c.papel === "admin" ? "administrador" : "adulto"}) <CancelarConvite id={c.id} email={c.email} /></li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <section aria-labelledby="h-dep">
        <h2 id="h-dep">Dependentes sob minha responsabilidade</h2>
        <ul>
          {dependentes.map((d) => {
            const rs = responsaveis.filter((r) => r.dependente_id === d.id).map((r) => r.user_id);
            const idade = idadeEm(d.nascimento, hoje);
            return (
              <li key={d.id}>
                {d.nome}, {idade} {idade === 1 ? "ano" : "anos"}. Responsáveis: {rs.map(nomeDe).join(", ")}
                <AdicionarResponsavel dependenteId={d.id} nome={d.nome} candidatos={membros.filter((m) => !rs.includes(m.user_id))} />
              </li>
            );
          })}
        </ul>
        <FormDependente />
      </section>

      {admin && orfaos.length > 0 && (
        <section aria-labelledby="h-orfaos">
          <h2 id="h-orfaos">Dependentes sem responsável</h2>
          <p>O responsável saiu da família. Ninguém vê os dados destes dependentes até um administrador assumir a responsabilidade (fica registrado).</p>
          <ul>
            {orfaos.map((o) => <li key={o.id}>{o.nome} <AssumirDependente dependenteId={o.id} nome={o.nome} /></li>)}
          </ul>
        </section>
      )}

      <Sair ultimo={membros.length === 1} />
    </main>
  );
}

import { type Status } from "@/lib/conteudo";
import { bloqueioStatus } from "@/lib/editores";
import { ROTULO_STATUS, acoesDeStatus, curto, quem, type ConfigPainel } from "@/lib/painel";
import { mudarStatus, restaurarVersao } from "./acoes";

const dataHora = (s: string | null) => (s ? new Date(s).toLocaleString("pt-BR") : "—");

export function BlocoFluxo({ cfg, id, row, eu }: { cfg: ConfigPainel; id: string; row: Record<string, unknown>; eu: string }) {
  const status = row.status as Status;
  const botoes = acoesDeStatus(status).map((a) => ({ ...a, bloqueio: bloqueioStatus(cfg.tabela, status, a.para, row) }));
  return (
    <section className="cartao" aria-labelledby="fluxo">
      <h2 id="fluxo">Revisão e publicação</h2>
      <p>Status: <span className={`admin-selo ${status}`}>{ROTULO_STATUS[status]}</span>{row.demonstracao ? <> <span className="selo-demo">Demonstração</span></> : null}</p>
      <p className="card-apoio">
        Revisado por: {quem(row.revisado_por as string | null, eu)} · Revisado em: {dataHora(row.revisado_em as string | null)} · Publicado em: {dataHora(row.publicado_em as string | null)}
      </p>
      {status === "publicado" && <p className="admin-aviso">Editar um item publicado o devolve para revisão: ele sai do ar até ser publicado de novo.</p>}
      <div className="admin-acoes">
        {botoes.map((a) => (
          <form key={a.para} action={mudarStatus.bind(null, cfg.slug, id, a.para)}>
            <button className={a.perigo ? "botao-perigo" : "botao"} disabled={!!a.bloqueio} aria-describedby={a.bloqueio ? `bloq-${a.para}` : undefined}>{a.rotulo}</button>
          </form>
        ))}
      </div>
      {botoes.filter((a) => a.bloqueio).map((a) => <p key={a.para} id={`bloq-${a.para}`} className="admin-aviso" role="note">{a.rotulo}: {a.bloqueio}</p>)}
    </section>
  );
}

type Versoes = { error: { message: string } | null; data: { id: number; autor: string | null; criado_em: string }[] | null };

export function BlocoVersoes({ cfg, id, versoes, eu }: { cfg: ConfigPainel; id: string; versoes: Versoes; eu: string }) {
  return (
    <section className="cartao" aria-labelledby="versoes">
      <h2 id="versoes">Histórico de versões</h2>
      {versoes.error ? (
        <p className="erro" role="alert">Não foi possível carregar as versões: {versoes.error.message}</p>
      ) : !versoes.data?.length ? (
        <p>Nenhuma versão guardada.</p>
      ) : (
        <ul>
          {versoes.data.map((v) => (
            <li key={v.id}>
              {dataHora(v.criado_em)} · {v.autor === eu ? "você" : v.autor ? curto(v.autor) : "sistema"}
              <form action={restaurarVersao.bind(null, cfg.slug, id, v.id)} style={{ display: "inline", marginLeft: 12 }}>
                <button className="botao-texto">Restaurar esta versão</button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <p className="card-apoio">Restaurar altera só os campos editáveis{cfg.slug === "receitas" || cfg.slug === "exercicios" ? " do item (ingredientes e ligações não são restaurados)" : ""}; status e datas de revisão não mudam.</p>
    </section>
  );
}

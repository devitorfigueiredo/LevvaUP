import { SeletorPerfil } from "@/components/SeletorPerfil";
import { AVISO_AVALIACAO, OBJETIVOS_E3, perguntasPara } from "@/lib/avaliacao";
import { contexto } from "@/lib/contexto";
import { FormAvaliacao } from "./FormAvaliacao";

export const metadata = { title: "Avaliação" };

const FAIXA = { crianca: "Criança", adolescente: "Adolescente", adulto: "Adulto", idoso: "Pessoa idosa" };
const INTENSIDADE = { nenhuma: "Nenhuma até avaliação profissional", leve: "Leve", moderada: "Até moderada", livre: "Conforme sua experiência" };
const BLOQUEIO: Record<string, string> = {
  meta_peso: "Metas de peso", restricao_calorica: "Restrição calórica", jejum: "Jejum",
  estimativa_calorica: "Estimativas de calorias", treino_intenso: "Treinos intensos", exercicio: "Sugestões de exercício",
};

export default async function Page() {
  const ctx = await contexto();
  const r = ctx.resultado;
  const respostas = ctx.avaliacao?.respostas ?? (ctx.perfil.tipo === "eu"
    ? { altura_cm: ctx.perfilProprio?.altura_cm ?? null, peso_kg: ctx.perfilProprio?.peso_kg ?? null } : {});
  return (
    <main>
      <h1>Avaliação · {ctx.nomePerfil.split(" ")[0]}</h1>
      <SeletorPerfil perfil={ctx.perfil} dependentes={ctx.dependentes} />
      <p className="dica">{AVISO_AVALIACAO}</p>

      {ctx.avaliacao && (
        <section className="card" aria-labelledby="h-res">
          <h2 id="h-res" className="card-titulo">Como o app vai cuidar deste perfil</h2>
          <p>Perfil: <strong>{FAIXA[r.faixa]}</strong> · Intensidade de exercícios: <strong>{INTENSIDADE[r.intensidadeMax]}</strong></p>
          {r.alertas.map((a) => <p key={a} className="alerta" role="note">{a}</p>)}
          {r.objetivos.length > 0 && <p>Objetivos considerados: {r.objetivos.map((o) => OBJETIVOS_E3[o]).join(", ")}.</p>}
          {r.objetivosRecusados.length > 0 && (
            <p>Não usados para este perfil, por segurança: {r.objetivosRecusados.map((o) => OBJETIVOS_E3[o]).join(", ")}.</p>
          )}
          {r.bloqueios.length > 0 && <p>O app não vai sugerir: {r.bloqueios.map((b) => BLOQUEIO[b]).join(", ")}.</p>}
          {r.regioesComDor.length > 0 && <p>Exercícios que carregam {r.regioesComDor.join(", ")} ficam fora das sugestões.</p>}
          <p className="dica">Última atualização: {new Date(ctx.avaliacao.em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
        </section>
      )}

      <FormAvaliacao perguntas={perguntasPara(ctx.faixa)} respostas={respostas} />
    </main>
  );
}

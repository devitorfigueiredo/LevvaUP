import Link from "next/link";
import { notFound } from "next/navigation";
import { type Status } from "@/lib/conteudo";
import { faltando, porSlug } from "@/lib/painel";
import { clienteServidor } from "@/lib/supabase/servidor";
import { BlocoFluxo, BlocoVersoes } from "../../blocos";
import { opcoesFk } from "../../dados";
import { FormEntidade } from "../../form";

export const metadata = { title: "Editar" };

type SP = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function Page({ params, searchParams }: { params: Promise<{ entidade: string; id: string }>; searchParams: Promise<SP> }) {
  const { entidade, id } = await params;
  const cfg = porSlug(entidade);
  if (!cfg || !cfg.editar) notFound();
  const sp = await searchParams;
  const novo = id === "novo";
  if (novo && !cfg.criar) notFound();
  if (!novo && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();

  let row: Record<string, unknown> = {};
  if (!novo) {
    const { data, error } = await supabase.from(cfg.tabela).select("*").eq("id", id).maybeSingle();
    if (error) return <main><h1>{cfg.titulo}</h1><p className="erro" role="alert">Não foi possível carregar: {error.message}</p></main>;
    if (!data) notFound();
    row = data;
  }
  const fks = cfg.campos.filter((c) => c.tipo === "fk");
  const listas = await Promise.all(fks.map((c) => opcoesFk(supabase, c)));
  const opcoes = Object.fromEntries(fks.map((c, i) => [c.col, listas[i]]));

  const versoes = novo ? null : await supabase.from("conteudo_versoes").select("id, autor, criado_em")
    .eq("tabela", cfg.tabela).eq("registro_id", id).order("criado_em", { ascending: false }).limit(30);

  const status = row.status as Status | undefined;
  const falta = novo ? [] : faltando(cfg, row);
  const msg = um(sp.msg);
  const erro = um(sp.erro);

  return (
    <main>
      <p><Link href={`/admin/${cfg.slug}`}>← {cfg.titulo}</Link></p>
      <h1>{novo ? `Novo ${cfg.tituloUm}` : `Editar ${cfg.tituloUm}`}</h1>
      {msg && <p role="status">{msg}</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}

      {status && <BlocoFluxo cfg={cfg} id={id} row={row} eu={user?.id ?? ""} />}

      {falta.length > 0 && <p className="admin-aviso" role="note"><strong>Incompleto:</strong> falta {falta.join(", ")}.</p>}

      <section className="cartao">
        <FormEntidade slug={cfg.slug} id={novo ? null : id} campos={cfg.campos} valores={row} opcoes={opcoes} />
      </section>

      {versoes && <BlocoVersoes cfg={cfg} id={id} versoes={versoes} eu={user?.id ?? ""} />}
    </main>
  );
}

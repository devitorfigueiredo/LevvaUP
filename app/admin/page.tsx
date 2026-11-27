import Link from "next/link";
import { PAINEL } from "@/lib/painel";
import { clienteServidor } from "@/lib/supabase/servidor";

export default async function Page() {
  const supabase = await clienteServidor();
  const contagens = await Promise.all(PAINEL.map(async (c) => {
    const { count, error } = await supabase.from(c.tabela).select("id", { count: "exact", head: true });
    return error ? null : count;
  }));
  return (
    <main>
      <h1>Painel de conteúdo</h1>
      <p>Gerencie alimentos, categorias, fontes, artigos e mídia sem mexer no código. Nada aparece para as famílias até ser publicado.</p>
      <ul className="admin-grade">
        {PAINEL.map((c, i) => (
          <li key={c.slug} className="card">
            <p className="card-titulo">{c.titulo}</p>
            <p className="card-valor">{contagens[i] ?? "—"}</p>
            <Link href={`/admin/${c.slug}`}>Abrir lista</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

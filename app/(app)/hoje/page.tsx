import { redirect } from "next/navigation";
import { EstadoVazio } from "@/components/EstadoVazio";
import { urlDaFoto } from "@/lib/fotoUrl";
import { clienteServidor } from "@/lib/supabase/servidor";

export const metadata = { title: "Hoje" };

export default async function Page() {
  const supabase = await clienteServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: p } = await supabase.from("profiles").select("nome, foto_path").eq("id", user.id).maybeSingle();
  const nome = p?.nome ?? "";
  const foto = await urlDaFoto(supabase, user.id, !!p?.foto_path);
  return (
    <main>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="" width={56} height={56} style={{ borderRadius: "50%", objectFit: "cover" }} />
        ) : (
          <span aria-hidden="true" className="avatar" style={{ width: 56, height: 56 }}>
            {(nome.trim()[0] ?? "?").toUpperCase()}
          </span>
        )}
        <h1 style={{ margin: 0 }}>Olá, {nome.trim().split(/\s+/)[0]}</h1>
      </div>
      <div style={{ marginTop: 24 }}><EstadoVazio icone="hoje" titulo="Seu plano do dia chega nas próximas fases" /></div>
    </main>
  );
}

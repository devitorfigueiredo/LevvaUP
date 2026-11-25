import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { perfilCompleto } from "@/lib/perfil";
import { destino, precisaPerfil } from "@/lib/rotas";


export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  let res = NextResponse.next({ request: req });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabase = url && anon
    ? createServerClient(url, anon, {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll(lista, headers) {
            lista.forEach(({ name, value }) => req.cookies.set(name, value));
            res = NextResponse.next({ request: req });
            lista.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
            Object.entries(headers ?? {}).forEach(([k, v]) => res.headers.set(k, v)); // anti-cache do @supabase/ssr
          },
        },
      })
    : null;
  let user = null;
  try {
    user = supabase ? (await supabase.auth.getUser()).data.user : null;
  } catch {
    // falha fechada: erro do Supabase = deslogado
  }

  const ir = (alvo: string) => {
    const r = NextResponse.redirect(new URL(alvo, req.url));
    res.cookies.getAll().forEach((c) => r.cookies.set(c));
    for (const h of ["Cache-Control", "Expires", "Pragma"]) {
      const v = res.headers.get(h);
      if (v) r.headers.set(h, v);
    }
    return r;
  };

  let completo = false; // erro na consulta = perfil incompleto
  if (user && precisaPerfil(pathname)) {
    try {
      const { data: perfil } = await supabase!
        .from("profiles").select("nome, nascimento, aceite_termos_em, termos_versao").eq("id", user.id).maybeSingle();
      completo = perfilCompleto(perfil, hojeEmSaoPaulo());
    } catch {} // falha fechada: completo continua false
  }

  const alvo = destino(pathname, !!user, completo);
  return alvo ? ir(alvo) : res;
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image|favicon\\.ico$|manifest\\.webmanifest$|icone-[^/]*\\.png$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};

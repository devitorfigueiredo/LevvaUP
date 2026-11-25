import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hojeEmSaoPaulo } from "@/lib/idade";
import { perfilCompleto } from "@/lib/perfil";

const PUBLICAS = ["/", "/entrar", "/criar-conta", "/recuperar-senha", "/nova-senha", "/termos", "/privacidade"];
const ehPublica = (p: string) => PUBLICAS.includes(p) || p === "/auth" || p.startsWith("/auth/");

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  let res = NextResponse.next({ request: req });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabase = url && anon
    ? createServerClient(url, anon, {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll(lista) {
            lista.forEach(({ name, value }) => req.cookies.set(name, value));
            res = NextResponse.next({ request: req });
            lista.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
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

  const ir = (destino: string) => {
    const r = NextResponse.redirect(new URL(destino, req.url));
    res.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  const publica = ehPublica(pathname);
  if (!user) return publica ? res : ir("/entrar");
  if (publica && pathname !== "/entrar" && pathname !== "/criar-conta") return res;

  let completo = false; // erro na consulta = perfil incompleto
  try {
    const { data: perfil } = await supabase!
      .from("profiles").select("nome, nascimento, aceite_termos_em, termos_versao").eq("id", user.id).maybeSingle();
    completo = perfilCompleto(perfil, hojeEmSaoPaulo());
  } catch {} // falha fechada: completo continua false

  if (publica) return completo ? ir("/hoje") : res; // /entrar e /criar-conta
  if (!completo && pathname !== "/completar-perfil") return ir("/completar-perfil");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image|favicon\\.ico$|manifest\\.webmanifest$|icone-[^/]*\\.png$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};

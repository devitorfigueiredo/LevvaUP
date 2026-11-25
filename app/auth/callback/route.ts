import { NextResponse, type NextRequest } from "next/server";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function GET(req: NextRequest) {
  const { searchParams, origin } = req.nextUrl;
  const code = searchParams.get("code");
  const p = searchParams.get("proximo") ?? "";
  // anti open redirect: só caminho interno, nunca "//host" nem "/\host"
  const proximo = p.startsWith("/") && !p.startsWith("//") && !p.startsWith("/\\") ? p : "/hoje";
  if (code) {
    try {
      const { error } = await (await clienteServidor()).auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL(proximo, origin));
    } catch {}
  }
  return NextResponse.redirect(new URL("/entrar", origin));
}

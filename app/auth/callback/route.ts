import { NextResponse, type NextRequest } from "next/server";
import { baseDoSite } from "@/lib/url";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const origin = new URL(baseDoSite(req.url)).origin;
  const code = searchParams.get("code");
  // anti open redirect: resolve como o navegador faria e exige a mesma origem
  const u = new URL(searchParams.get("proximo") || "/hoje", origin);
  const destino = u.origin === origin ? u : new URL("/hoje", origin);
  if (code) {
    try {
      const { error } = await (await clienteServidor()).auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(destino);
    } catch {}
  }
  return NextResponse.redirect(new URL("/entrar", origin));
}

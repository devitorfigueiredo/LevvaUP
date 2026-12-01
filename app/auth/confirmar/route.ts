import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { baseDoSite } from "@/lib/url";
import { clienteServidor } from "@/lib/supabase/servidor";

// Links dos e-mails (confirmação, recuperação, troca de e-mail) via token_hash:
// funciona em qualquer navegador, ao contrário do PKCE do /auth/callback.
const TIPOS: EmailOtpType[] = ["signup", "recovery", "email_change", "email", "invite"];

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const origin = new URL(baseDoSite(req.url)).origin;
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  // anti open redirect: resolve como o navegador faria e exige a mesma origem
  const u = new URL(searchParams.get("proximo") || "/hoje", origin);
  const destino = u.origin === origin ? u : new URL("/hoje", origin);
  if (token_hash && type && TIPOS.includes(type)) {
    try {
      const { error } = await (await clienteServidor()).auth.verifyOtp({ token_hash, type });
      if (!error) return NextResponse.redirect(destino);
    } catch {}
  }
  return NextResponse.redirect(new URL(type === "recovery" ? "/recuperar-senha" : "/entrar", origin));
}

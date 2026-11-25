import { NextResponse, type NextRequest } from "next/server";
import { baseDoSite } from "@/lib/url";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function POST(req: NextRequest) {
  try {
    await (await clienteServidor()).auth.signOut();
  } catch {}
  return NextResponse.redirect(new URL("/", baseDoSite(req.url)), 303);
}

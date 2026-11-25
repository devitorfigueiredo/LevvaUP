import { NextResponse, type NextRequest } from "next/server";
import { clienteServidor } from "@/lib/supabase/servidor";

export async function POST(req: NextRequest) {
  try {
    await (await clienteServidor()).auth.signOut();
  } catch {}
  return NextResponse.redirect(new URL("/", req.url), 303);
}

export function GET(req: NextRequest) {
  return NextResponse.redirect(new URL("/", req.url), 303);
}

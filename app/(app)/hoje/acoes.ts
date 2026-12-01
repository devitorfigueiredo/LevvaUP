"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { COOKIE_PERFIL } from "@/lib/perfilSelecionado";

// O valor é só uma preferência; a página revalida contra os dependentes do usuário a cada leitura.
export async function escolherPerfil(formData: FormData) {
  const id = String(formData.get("perfil") ?? "");
  const jar = await cookies();
  jar.set(COOKIE_PERFIL, id.slice(0, 64), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout"); // todas as telas que dependem do perfil escolhido
}

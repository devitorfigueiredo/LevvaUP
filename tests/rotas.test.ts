import { describe, expect, it } from "vitest";
import { destino } from "@/lib/rotas";

// [caminho, logado, completo, esperado]
const casos: [string, boolean, boolean, string | null][] = [
  ["/", false, false, null],
  ["/hoje", false, false, "/entrar"],
  ["/hoje", true, false, "/completar-perfil"],
  ["/hoje", true, true, null],
  ["/sair", true, false, null],
  ["/sair", false, false, null],
  ["/completar-perfil", false, false, "/entrar"],
  ["/completar-perfil", true, false, null],
  ["/completar-perfil", true, true, "/hoje"],
  ["/entrar", true, true, "/hoje"],
  ["/entrar", true, false, null],
  ["/api/exportar", true, false, null],
  ["/api/exportar", false, false, "/entrar"],
  ["/mais/conta", true, false, "/completar-perfil"],
  ["/auth/callback", false, false, null],
  ["/termos-x", false, false, "/entrar"],
  ["/convite/abc", false, false, null],
  ["/convite/abc", true, false, null],
  ["/convite/abc", true, true, null],
  ["/convite", false, false, "/entrar"],
  ["/admin", false, false, "/entrar"],
  ["/admin/alimentos", true, false, "/completar-perfil"],
  ["/admin/alimentos", true, true, null],
];

describe("destino", () => {
  it.each(casos)("%s logado=%s completo=%s -> %s", (p, logado, completo, esperado) => {
    expect(destino(p, logado, completo)).toBe(esperado);
  });
});

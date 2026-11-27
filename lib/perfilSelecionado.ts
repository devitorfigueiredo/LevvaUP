export const COOKIE_PERFIL = "levvaup_perfil";

export type PerfilSelecionado = { tipo: "eu" } | { tipo: "dependente"; id: string; nome: string };

// Qualquer valor que não seja um dependente sob minha responsabilidade cai em "eu".
export function resolverPerfil(cookie: string | undefined, dependentes: { id: string; nome: string }[]): PerfilSelecionado {
  const d = cookie ? dependentes.find((x) => x.id === cookie) : undefined;
  return d ? { tipo: "dependente", id: d.id, nome: d.nome } : { tipo: "eu" };
}

export function saudacao(hora: number): string {
  return hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
}

export function horaEmSaoPaulo(): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
}

const ROTULOS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

// Segunda a domingo da semana de `hoje` (Date local com a data de São Paulo).
export function semanaAtual(hoje: Date): { rotulo: string; dia: number; hoje: boolean }[] {
  const deslocamento = (hoje.getDay() + 6) % 7;
  return ROTULOS.map((rotulo, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - deslocamento + i);
    return { rotulo, dia: d.getDate(), hoje: i === deslocamento };
  });
}

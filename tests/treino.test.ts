import { describe, expect, it } from "vitest";
import { exerciciosPermitidos, frequenciaSemanal, gastoAproximado, prescricaoInicial, sugerirProgressao, type ExercicioBib } from "@/lib/treino";

const ex = (nome: string, grupos: string[], equipamentos: string[] = []): ExercicioBib => ({ id: nome, nome, grupos, equipamentos, publicado: true });
const lista = [ex("Agachamento", ["Quadríceps", "Glúteos"]), ex("Flexão", ["Peitoral", "Tríceps"]), ex("Remada elástico", ["Dorsais", "Bíceps"], ["Elástico"]), ex("Supino", ["Peitoral"], ["Barra"]), ex("Sem grupo", [])];

describe("montagem de treino", () => {
  it("divisão, equipamento disponível e grupos", () => {
    expect(exerciciosPermitidos(lista, { divisao: "A", equipamentos: [], regioesComDor: [], intensidade: "moderada" }).map((e) => e.nome)).toEqual(["Flexão"]);
    expect(exerciciosPermitidos(lista, { divisao: "A", equipamentos: ["Barra"], regioesComDor: [], intensidade: "moderada" }).map((e) => e.nome)).toEqual(["Flexão", "Supino"]);
    expect(exerciciosPermitidos(lista, { divisao: "full", equipamentos: ["Elástico"], regioesComDor: [], intensidade: "livre" })).toHaveLength(3);
  });
  it("dor persistente no joelho tira exercícios de perna; sintoma (nenhuma) tira tudo", () => {
    expect(exerciciosPermitidos(lista, { divisao: "full", equipamentos: [], regioesComDor: ["joelho"], intensidade: "leve" }).map((e) => e.nome)).toEqual(["Flexão"]);
    expect(exerciciosPermitidos(lista, { divisao: "full", equipamentos: [], regioesComDor: [], intensidade: "nenhuma" })).toEqual([]);
  });
  it("prescrição inicial mais leve para intensidade leve", () => {
    expect(prescricaoInicial("leve")).toEqual({ series: 2, repeticoes: 10, intervalo_s: 90 });
  });
});

describe("progressão conservadora", () => {
  const alvo = { series: 3, repeticoes: 10, carga_kg: 10 };
  const ok = [{ repeticoes: 10, carga_kg: 10 }, { repeticoes: 10, carga_kg: 10 }, { repeticoes: 10, carga_kg: 10 }];
  it("completou com folga: +1 repetição", () => expect(sugerirProgressao(alvo, ok, 6, 0, "moderada").acao).toBe("mais_repeticoes"));
  it("não completou ou esforço alto: mantém", () => {
    expect(sugerirProgressao(alvo, ok.slice(0, 2), 6, 0, "moderada").acao).toBe("manter");
    expect(sugerirProgressao(alvo, ok, 8, 0, "moderada").acao).toBe("manter");
  });
  it("desconforto leve ou esforço máximo: reduz; desconforto relevante: pausa", () => {
    expect(sugerirProgressao(alvo, ok, 9, 0, "moderada")).toMatchObject({ acao: "reduzir", repeticoes: 8 });
    expect(sugerirProgressao(alvo, ok, 5, 2, "moderada").acao).toBe("reduzir");
    expect(sugerirProgressao(alvo, ok, 5, 5, "livre").acao).toBe("pausar");
  });
  it("no teto de repetições: carga +5% (mín. 0,5 kg); no leve nunca aumenta carga", () => {
    const teto = { series: 3, repeticoes: 15, carga_kg: 10 };
    const feitas = Array(3).fill({ repeticoes: 15, carga_kg: 10 });
    expect(sugerirProgressao(teto, feitas, 6, 0, "moderada")).toMatchObject({ acao: "mais_carga", carga_kg: 10.5, repeticoes: 10 });
    expect(sugerirProgressao({ ...teto, repeticoes: 12 }, Array(3).fill({ repeticoes: 12, carga_kg: 10 }), 5, 0, "leve").acao).toBe("manter");
  });
  it("intensidade nenhuma: pausa", () => expect(sugerirProgressao(alvo, ok, 3, 0, "nenhuma").acao).toBe("pausar"));
});

describe("atividades", () => {
  it("gasto aproximado por MET; sem peso ou bloqueado, nada", () => {
    expect(gastoAproximado("caminhada", 60, 70, false)).toBe(245);
    expect(gastoAproximado("caminhada", 60, null, false)).toBeNull();
    expect(gastoAproximado("corrida", 30, 60, true)).toBeNull();
  });
  it("frequência semanal = dias distintos nos últimos 7", () => {
    expect(frequenciaSemanal(["2026-12-01", "2026-12-01", "2026-11-28", "2026-11-20"], new Date(2026, 11, 1))).toBe(2);
  });
});

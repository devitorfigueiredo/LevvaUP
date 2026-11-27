import { describe, expect, it } from "vitest";
import { lerNumero, paraExibir, paraGramas } from "@/lib/unidades";

describe("paraGramas", () => {
  it("converte g, kg e mg", () => {
    expect(paraGramas(150, "g")).toBe(150);
    expect(paraGramas(1.5, "kg")).toBe(1500);
    expect(paraGramas(250, "mg")).toBe(0.25);
    expect(paraGramas(2, "KG")).toBe(2000);
  });
  it("mL e L só com densidade 1 declarada", () => {
    expect(paraGramas(200, "mL", { densidade1: true })).toBe(200);
    expect(paraGramas(1, "L", { densidade1: true })).toBe(1000);
    expect(() => paraGramas(200, "mL")).toThrow(/densidade/);
    expect(() => paraGramas(1, "l")).toThrow(/densidade/);
  });
  it("recusa unidade desconhecida e quantidade inválida", () => {
    expect(() => paraGramas(1, "xícara")).toThrow();
    expect(() => paraGramas(-1, "g")).toThrow();
    expect(() => paraGramas(Number.NaN, "g")).toThrow();
  });
});

describe("paraExibir", () => {
  it("arredonda só na exibição, em pt-BR", () => {
    expect(paraExibir(192.38775)).toBe("192,4");
    expect(paraExibir(192.38775, 0)).toBe("192");
    expect(paraExibir(1234.5)).toBe("1.234,5");
    expect(paraExibir(0)).toBe("0");
  });
  it("null aparece como indisponível", () => {
    expect(paraExibir(null)).toBe("indisponível");
  });
});

describe("lerNumero", () => {
  it("aceita vírgula decimal e milhar com ponto", () => {
    expect(lerNumero("1,5")).toBe(1.5);
    expect(lerNumero("1.234,56")).toBe(1234.56);
    expect(lerNumero("128.2585")).toBe(128.2585);
    expect(lerNumero(" 42 ")).toBe(42);
    expect(lerNumero(3)).toBe(3);
  });
  it("vazio é indisponível (null); texto inválido é recusado", () => {
    expect(lerNumero("")).toBeNull();
    expect(lerNumero("  ")).toBeNull();
    expect(lerNumero(null)).toBeNull();
    expect(() => lerNumero("abc")).toThrow();
    expect(() => lerNumero("1,2,3")).toThrow();
    expect(() => lerNumero("Tr")).toThrow();
  });
  it("milhar sem decimal (1.234) é ambíguo sem separador decimal configurado", () => {
    expect(() => lerNumero("1.234")).toThrow(/ambíguo/);
    expect(() => lerNumero("12.345.678")).toThrow(/ambíguo/);
    expect(lerNumero("1.234", { decimal: "," })).toBe(1234);
    expect(lerNumero("1.234", { decimal: "." })).toBe(1.234);
    expect(lerNumero("1,234.5", { decimal: "." })).toBe(1234.5);
    expect(lerNumero("1.2345")).toBe(1.2345); // 4 casas: não é milhar
  });
});

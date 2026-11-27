import { describe, expect, it } from "vitest";
import { lerCsv, escreverCsv } from "@/lib/csv";

describe("lerCsv", () => {
  it("lê acentos, aspas, vírgula e quebra de linha dentro de aspas", () => {
    const t = 'nome,obs\r\nMaçã,"doce, crocante"\r\n"Pão ""francês""","linha 1\nlinha 2"\r\n';
    expect(lerCsv(t)).toEqual([
      ["nome", "obs"],
      ["Maçã", "doce, crocante"],
      ['Pão "francês"', "linha 1\nlinha 2"],
    ]);
  });
  it("remove BOM, ignora linhas vazias e a quebra final", () => {
    expect(lerCsv("﻿a,b\n\n1,2\n")).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("detecta ponto e vírgula (Excel pt-BR) e aceita separador explícito", () => {
    expect(lerCsv("nome;energia\nArroz;128,2585")).toEqual([["nome", "energia"], ["Arroz", "128,2585"]]);
    expect(lerCsv("a;b,c", { separador: "," })).toEqual([["a;b", "c"]]);
  });
  it("mantém campos vazios", () => {
    expect(lerCsv("a,,c\n,,")).toEqual([["a", "", "c"], ["", "", ""]]);
  });
  it("aspas sem fechar ou texto depois da aspa de fechamento são erro", () => {
    expect(() => lerCsv('a,"b\n1,2')).toThrow(/aspas/);
    expect(() => lerCsv('"a"b,c')).toThrow(/aspas/);
  });
});

describe("escreverCsv", () => {
  it("coloca aspas só quando precisa, CRLF e null vazio", () => {
    expect(escreverCsv([["nome", "obs"], ["Maçã", 'diz "oi", ok'], ["x", null], [1.5, "a\nb"]])).toBe(
      'nome,obs\r\nMaçã,"diz ""oi"", ok"\r\nx,\r\n1.5,"a\nb"\r\n',
    );
  });
  it("ponto e vírgula e BOM opcionais; ida e volta preserva o conteúdo", () => {
    const linhas = [["nome", "energia"], ["Feijão; carioca", "76,4241"]];
    const t = escreverCsv(linhas, { separador: ";", bom: true });
    expect(t.startsWith("﻿")).toBe(true);
    expect(lerCsv(t)).toEqual(linhas);
  });
});

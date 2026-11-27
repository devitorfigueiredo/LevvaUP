// CSV RFC 4180 sem dependência: aspas, aspas dobradas, separador e quebra de linha dentro de aspas, BOM.
// Separador "," ou ";" (Excel pt-BR); sem opção, detecta pela primeira linha.

type Opcoes = { separador?: "," | ";" };

export function lerCsv(texto: string, opcoes: Opcoes = {}): string[][] {
  const t = texto.replace(/^﻿/, "");
  const primeira = t.split(/\r?\n/, 1)[0];
  const sep = opcoes.separador ?? (primeira.split(";").length > primeira.split(",").length ? ";" : ",");
  const linhas: string[][] = [];
  let linha: string[] = [];
  let campo = "";
  let comecou = false; // o campo atual já tem conteúdo (ou aspas): aspas a seguir são literais/erro
  let nLinha = 1;
  let i = 0;
  const fechaCampo = () => { linha.push(campo); campo = ""; comecou = false; };
  const fechaLinha = () => {
    const vazia = linha.length === 0 && !comecou;
    fechaCampo();
    if (!vazia) linhas.push(linha); // linha em branco é ignorada
    linha = [];
  };
  while (i < t.length) {
    const c = t[i];
    if (c === '"' && !comecou) {
      const inicio = nLinha;
      comecou = true;
      i++;
      for (;;) {
        if (i >= t.length) throw new Error(`aspas sem fechar (linha ${inicio})`);
        if (t[i] === '"') {
          if (t[i + 1] === '"') { campo += '"'; i += 2; continue; }
          i++;
          break;
        }
        if (t[i] === "\n") nLinha++;
        campo += t[i++];
      }
      if (i < t.length && t[i] !== sep && t[i] !== "\r" && t[i] !== "\n")
        throw new Error(`texto depois das aspas de fechamento (linha ${nLinha})`);
    } else if (c === sep) {
      fechaCampo();
      i++;
    } else if (c === "\r" || c === "\n") {
      fechaLinha();
      i += c === "\r" && t[i + 1] === "\n" ? 2 : 1;
      nLinha++;
    } else {
      campo += c;
      comecou = true;
      i++;
    }
  }
  if (comecou || linha.length) fechaLinha();
  return linhas;
}

export function escreverCsv(linhas: (string | number | null)[][], opcoes: Opcoes & { bom?: boolean } = {}): string {
  const sep = opcoes.separador ?? ",";
  const precisaAspas = new RegExp(`["\\r\\n${sep}]|^\\s|\\s$`);
  const corpo = linhas
    .map((l) => l.map((v) => {
      const s = v === null ? "" : String(v);
      return precisaAspas.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(sep) + "\r\n")
    .join("");
  return (opcoes.bom ? "﻿" : "") + corpo;
}

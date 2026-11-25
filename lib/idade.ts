const DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

// Compara ano/mês/dia direto (sem Date.parse de string) para evitar deslocamento de fuso.
export function idadeEm(nascimento: string, hoje: Date): number {
  const m = DATA.exec(nascimento);
  if (!m) return NaN;
  const ano = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  const nasc = new Date(ano, mes - 1, dia);
  if (nasc.getFullYear() !== ano || nasc.getMonth() !== mes - 1 || nasc.getDate() !== dia) return NaN;
  const mesHoje = hoje.getMonth() + 1;
  const antesDoAniversario = mesHoje < mes || (mesHoje === mes && hoje.getDate() < dia);
  return hoje.getFullYear() - ano - (antesDoAniversario ? 1 : 0);
}

export function maiorDeIdade(nascimento: string, hoje: Date = new Date()): boolean {
  return idadeEm(nascimento, hoje) >= 18;
}

// O servidor pode rodar em UTC: devolve um Date local cujo ano/mês/dia é a data de hoje em São Paulo.
export function hojeEmSaoPaulo(): Date {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const n = (t: string) => Number(partes.find((p) => p.type === t)!.value);
  return new Date(n("year"), n("month") - 1, n("day"));
}

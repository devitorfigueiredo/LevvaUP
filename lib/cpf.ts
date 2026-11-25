import { createHmac } from "node:crypto";

export function soDigitos(s: string): string {
  return s.replace(/\D/g, "");
}

export function cpfValido(cpf: string): boolean {
  const d = soDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (let t = 9; t < 11; t++) {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(d[i]) * (t + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[t])) return false;
  }
  return true;
}

// Hash guardado no lugar do CPF em texto puro; o segredo fica fora do banco.
export function cpfHash(cpf: string, segredo: string): string {
  if (!segredo) throw new Error("CPF_SEGREDO ausente: hash sem segredo seria fraco");
  return createHmac("sha256", segredo).update(soDigitos(cpf)).digest("hex");
}

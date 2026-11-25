export function errosSenha(senha: string): string[] {
  const erros: string[] = [];
  if (senha.length < 8) erros.push("Mínimo de 8 caracteres");
  const chars = [...senha];
  const maiuscula = chars.some((c) => c !== c.toLowerCase() && c === c.toUpperCase());
  const minuscula = chars.some((c) => c !== c.toUpperCase() && c === c.toLowerCase());
  const especial = chars.some((c) => c.toLowerCase() === c.toUpperCase() && !/\d/.test(c));
  if (!maiuscula) erros.push("Pelo menos 1 letra maiúscula");
  if (!minuscula) erros.push("Pelo menos 1 letra minúscula");
  if (!especial) erros.push("Pelo menos 1 caractere especial");
  return erros;
}

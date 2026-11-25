export function errosSenha(senha: string): string[] {
  const erros: string[] = [];
  const chars = [...senha];
  if (chars.length < 8) erros.push("Mínimo de 8 caracteres");
  if (!chars.some((c) => /\p{Lu}/u.test(c))) erros.push("Pelo menos 1 letra maiúscula");
  if (!chars.some((c) => /\p{Ll}/u.test(c))) erros.push("Pelo menos 1 letra minúscula");
  if (!chars.some((c) => !/[\p{L}\p{Nd}]/u.test(c))) erros.push("Pelo menos 1 caractere especial");
  return erros;
}

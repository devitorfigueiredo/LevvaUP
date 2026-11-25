// shortcut: memória de um processo só (Hostinger), trocar por tabela no Supabase se houver mais de uma instância
const tentativas = new Map<string, number[]>();

export function permitir(chave: string, agora = Date.now(), max = 5, janelaMs = 600_000): boolean {
  const recentes = (tentativas.get(chave) ?? []).filter((t) => agora - t < janelaMs);
  if (recentes.length >= max) {
    tentativas.set(chave, recentes);
    return false;
  }
  recentes.push(agora);
  tentativas.set(chave, recentes);
  return true;
}

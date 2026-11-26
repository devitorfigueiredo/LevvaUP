// Web Crypto global: funciona no Node (testes) e no runtime do Next, sem node:crypto.

export function gerarToken(): string {
  const b = globalThis.crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function hashToken(t: string): Promise<string> {
  const d = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, "0")).join("");
}

export function linkDoConvite(base: string, token: string): string {
  return `${base.replace(/\/+$/, "")}/convite/${token}`;
}

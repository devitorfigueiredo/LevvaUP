const PUBLICAS = ["/", "/entrar", "/criar-conta", "/recuperar-senha", "/nova-senha", "/termos", "/privacidade", "/sair"];
export const ehPublica = (p: string) => PUBLICAS.includes(p) || p === "/auth" || p.startsWith("/auth/") || p.startsWith("/convite/");

const SO_LOGIN = ["/completar-perfil", "/api/exportar"]; // exigem login, mas não perfil completo
const VAI_PARA_HOJE = ["/entrar", "/criar-conta", "/completar-perfil"]; // com perfil completo, redireciona

// Logado: só /entrar, /criar-conta, /completar-perfil e rotas privadas dependem do perfil.
export const precisaPerfil = (p: string) => (!ehPublica(p) && p !== "/api/exportar") || VAI_PARA_HOJE.includes(p);

// null = deixa passar; senão, o caminho do redirect.
export function destino(pathname: string, logado: boolean, completo: boolean): string | null {
  if (!logado) return ehPublica(pathname) ? null : "/entrar";
  if (VAI_PARA_HOJE.includes(pathname)) return completo ? "/hoje" : null;
  if (ehPublica(pathname) || SO_LOGIN.includes(pathname)) return null;
  return completo ? null : "/completar-perfil";
}

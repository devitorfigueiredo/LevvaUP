import { afterEach, describe, expect, it } from "vitest";
import { baseDoSite, ipDaRequisicao } from "@/lib/url";

const antes = process.env.NEXT_PUBLIC_SITE_URL;
afterEach(() => {
  if (antes === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = antes;
});

describe("baseDoSite", () => {
  it("usa a URL do site sem barra final", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://levvaup.com.br/";
    expect(baseDoSite("http://localhost:3000/sair?x=1")).toBe("https://levvaup.com.br");
  });
  it("sem env, usa a origem da requisição", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(baseDoSite("http://localhost:3000/sair?x=1")).toBe("http://localhost:3000");
  });
});

describe("ipDaRequisicao", () => {
  it("prefere x-real-ip (sobrescrito pelo proxy) e ignora x-forwarded-for forjado", () =>
    expect(ipDaRequisicao(new Headers({ "x-real-ip": "5.6.7.8", "x-forwarded-for": "9.9.9.9, 5.6.7.8" }))).toBe("5.6.7.8"));
  it("sem x-real-ip, usa a última entrada do x-forwarded-for (a do proxy)", () =>
    expect(ipDaRequisicao(new Headers({ "x-forwarded-for": "9.9.9.9, 5.6.7.8" }))).toBe("5.6.7.8"));
  it("sem cabeçalho, desconhecido", () => expect(ipDaRequisicao(new Headers())).toBe("desconhecido"));
});

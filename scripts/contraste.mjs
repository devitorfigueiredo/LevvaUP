// Contraste WCAG 2.x dos pares principais. Uso: node scripts/contraste.mjs
const lum = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const razao = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const claro = { fundo: "#F5F1E8", cartao: "#FFFDF8", texto: "#25332F", mudo: "#53625C", primaria: "#28634F", sobre: "#FFFFFF", suave: "#A8C5AC", erro: "#A31D2B", ok: "#1E6B3A", aviso: "#7A4F00", info: "#1F5A8A", borda: "#7C8C84" };
const escuro = { fundo: "#121A17", cartao: "#1B2622", texto: "#EEF3EF", mudo: "#A9B8B1", primaria: "#8CCBA9", sobre: "#0E1512", suave: "#2C4A3D", erro: "#FF9AA2", ok: "#7FD39A", aviso: "#F0C070", info: "#8FC1EB", borda: "#7C8D85" };
const pares = (t) => [
  ["texto / fundo", t.texto, t.fundo, 4.5], ["texto / cartão", t.texto, t.cartao, 4.5],
  ["texto discreto / fundo", t.mudo, t.fundo, 4.5], ["texto discreto / cartão", t.mudo, t.cartao, 4.5],
  ["botão primário (texto / verde)", t.sobre, t.primaria, 4.5], ["link / fundo", t.primaria, t.fundo, 4.5], ["link / cartão", t.primaria, t.cartao, 4.5],
  ["texto / item ativo do menu", t.texto, t.suave, 4.5],
  ["erro / cartão", t.erro, t.cartao, 4.5], ["sucesso / cartão", t.ok, t.cartao, 4.5], ["aviso / cartão", t.aviso, t.cartao, 4.5], ["info / cartão", t.info, t.cartao, 4.5],
  ["borda de campo / cartão (não texto)", t.borda, t.cartao, 3],
];
if (process.argv[1].endsWith("contraste.mjs")) {
  for (const [n, t] of [["CLARO", claro], ["ESCURO", escuro]]) {
    console.log(n);
    for (const [r, a, b, min] of pares(t)) { const v = razao(a, b); console.log(`${v >= min ? "OK  " : "FALHA"} ${v.toFixed(2)}:1 (mín ${min}) ${r} ${a} em ${b}`); }
  }
}

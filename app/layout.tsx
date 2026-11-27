import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";

const titulo = Manrope({ subsets: ["latin"], variable: "--fonte-titulo", display: "swap" });
const texto = Inter({ subsets: ["latin"], variable: "--fonte-texto", display: "swap" });

export const metadata: Metadata = {
  title: { default: "LevvaUp — Vida em Família", template: "%s · LevvaUp" },
  description: "Alimentação, movimento, sono e evolução, sem anúncios e sem rastreadores.",
};
export const viewport: Viewport = { themeColor: "#28634F", viewportFit: "cover" };

// Roda antes da pintura: aplica tema e tamanho da letra guardados (evita piscar).
const PREFERENCIAS = `(function(){var r=document.documentElement;try{var t=localStorage.getItem("levvaup:tema"),l=localStorage.getItem("levvaup:letra");r.dataset.tema=/^(claro|escuro)$/.test(t)?t:"sistema";r.style.setProperty("--escala",/^(112|125)$/.test(l)?l:"100")}catch(e){r.dataset.tema="sistema"}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: PREFERENCIAS }} /></head>
      <body>{children}</body>
    </html>
  );
}

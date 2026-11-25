import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vida em Família",
  description: "Alimentação, movimento, sono e evolução, sem anúncios e sem rastreadores.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

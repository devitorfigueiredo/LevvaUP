import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Importação de CSV/JSON do painel de conteúdo (até 2.000 registros) passa de 1 MB.
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
};

export default nextConfig;

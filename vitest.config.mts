import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => ({
  test: {
    environment: "node",
    passWithNoTests: true,
    env: loadEnv(mode, process.cwd(), ""), // carrega .env.local para o teste de RLS
  },
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
}));

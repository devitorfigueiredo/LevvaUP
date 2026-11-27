// Cria contas FICTÍCIAS no Supabase de teste e grava as credenciais em .env.teste.local (fora do Git).
// Uso: node --env-file=.env.local scripts/contas-teste.mjs
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.SUPABASE_SERVICE_KEY;
if (!url || !chave || !url.includes("hvoxjdhrttbveyulyfyh")) throw new Error("Só roda no projeto de teste.");
const admin = createClient(url, chave, { auth: { persistSession: false } });

const senha = () => "Tt!" + randomBytes(9).toString("base64url");
const contas = [
  { chave: "ANA", nome: "Ana Teste", email: "ana.teste@example.com" },
  { chave: "BRUNO", nome: "Bruno Teste", email: "bruno.teste@example.com" },
];
const linhas = ["# Contas fictícias do Supabase de teste. Fora do Git."];
for (const c of contas) {
  const s = senha();
  const { data: lista } = await admin.auth.admin.listUsers({ perPage: 200 });
  const velho = lista?.users.find((u) => u.email === c.email);
  if (velho) await admin.auth.admin.deleteUser(velho.id);
  const { error } = await admin.auth.admin.createUser({
    email: c.email, password: s, email_confirm: true,
    user_metadata: { nome: c.nome, nascimento: "1988-04-12", termos_versao: "2026-11-25" },
  });
  if (error) throw error;
  linhas.push(`TESTE_${c.chave}_EMAIL=${c.email}`, `TESTE_${c.chave}_SENHA=${s}`);
}
writeFileSync(".env.teste.local", linhas.join("\n") + "\n");
console.log("Contas de teste criadas; credenciais em .env.teste.local");

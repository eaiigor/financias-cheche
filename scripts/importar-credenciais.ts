// Copia as credenciais do credenciais.txt para o .env sem imprimir nenhum valor.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

if (existsSync(".env")) {
  console.log(".env já existe; nada foi alterado.");
  process.exit(0);
}
if (!existsSync("credenciais.txt")) {
  console.error("credenciais.txt não encontrado.");
  process.exit(1);
}

const lidos: Record<string, string> = {};
for (const linha of readFileSync("credenciais.txt", "utf8").split(/\r?\n/)) {
  const m = linha.match(/^\s*([A-Za-z_]+)\s*[:=]\s*(.+?)\s*$/);
  if (m) lidos[m[1].toLowerCase().replace(/_/g, "")] = m[2];
}

const env: Record<string, string> = {
  PLUGGY_CLIENT_ID: lidos.clientid ?? "",
  PLUGGY_CLIENT_SECRET: lidos.clientsecret ?? "",
  PLUGGY_ITEM_ID: lidos.itemid ?? "",
  SESSAO_SEGREDO: randomBytes(32).toString("hex"),
  SENHA_HASH: "",
  DB_PATH: "data/financas.db",
  PORTA: "3000",
};

writeFileSync(".env", Object.entries(env).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
const preenchidas = Object.keys(env).filter((k) => env[k] !== "");
const vazias = Object.keys(env).filter((k) => env[k] === "");
console.log(`.env criado. Preenchidas: ${preenchidas.join(", ")}`);
if (vazias.length) console.log(`Vazias: ${vazias.join(", ")}`);

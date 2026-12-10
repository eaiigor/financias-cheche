import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gerarHash } from "@/auth/senha";

const senha = process.argv[2];
if (!senha || senha.length < 4) {
  console.error("Uso: npm run definir-senha -- <senha> (mínimo 4 caracteres)");
  process.exit(1);
}
if (!existsSync(".env")) {
  console.error(".env não encontrado. Rode antes: npx tsx scripts/importar-credenciais.ts");
  process.exit(1);
}

const linha = `SENHA_HASH=${gerarHash(senha)}`;
const atual = readFileSync(".env", "utf8");
const novo = /^SENHA_HASH=.*$/m.test(atual) ? atual.replace(/^SENHA_HASH=.*$/m, linha) : `${atual.trimEnd()}\n${linha}\n`;
writeFileSync(".env", novo);
console.log("Senha definida.");

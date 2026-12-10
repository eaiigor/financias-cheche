// Trava de privacidade: impede que nomes e valores reais entrem no git.
// Os termos proibidos ficam em .privado/termos.txt (ignorado pelo git), um por linha; "#" comenta.
//   node scripts/verificar-privacidade.mjs          → confere o que está no stage (usado no pre-commit)
//   node scripts/verificar-privacidade.mjs --tudo   → confere todos os arquivos versionados
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const ARQUIVO = ".privado/termos.txt";
const normal = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

if (!existsSync(ARQUIVO)) {
  console.warn(`⚠ ${ARQUIVO} não existe: a trava de privacidade não tem o que procurar.`);
  process.exit(0);
}
const termos = readFileSync(ARQUIVO, "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"))
  .map(normal);

const achados = [];
const conferir = (arquivo, linha, texto) => {
  const t = normal(texto);
  for (const termo of termos) if (t.includes(termo)) achados.push(`${arquivo}:${linha}  →  "${termo}"`);
};

if (process.argv.includes("--tudo")) {
  for (const arquivo of git("ls-files", "-z").split("\0").filter(Boolean)) {
    if (!existsSync(arquivo)) continue;
    readFileSync(arquivo, "utf8").split("\n").forEach((l, i) => conferir(arquivo, i + 1, l));
  }
} else {
  let arquivo = "";
  let linha = 0;
  for (const l of git("diff", "--cached", "-U0", "--no-color", "--no-ext-diff").split("\n")) {
    if (l.startsWith("+++ ")) arquivo = l.slice(6);
    else if (l.startsWith("@@")) linha = Number(/\+(\d+)/.exec(l)?.[1] ?? 0);
    else if (l.startsWith("+")) conferir(arquivo, linha++, l.slice(1));
  }
  // O nome do arquivo também conta.
  for (const a of git("diff", "--cached", "--name-only").split("\n").filter(Boolean)) conferir(a, 0, a);
}

if (achados.length) {
  console.error("✖ Dado pessoal encontrado — commit bloqueado:\n  " + achados.join("\n  "));
  console.error(`\nTroque por um dado fictício. (Os termos vêm de ${ARQUIVO}.)`);
  process.exit(1);
}
console.log("✓ Trava de privacidade: nada pessoal.");

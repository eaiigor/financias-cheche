// Node 18 não tem --env-file; os scripts carregam o .env por aqui (o Next carrega sozinho).
import { existsSync, readFileSync } from "node:fs";

export function carregarDotEnv(caminho = ".env"): void {
  if (!existsSync(caminho)) return;
  for (const linha of readFileSync(caminho, "utf8").split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

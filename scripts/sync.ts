import { abrirDb } from "@/db/cliente";
import { lerEnv } from "@/lib/env";
import { criarFontePluggy } from "@/pluggy/fonte";
import { sincronizar } from "@/sync/sincronizar";
import { carregarDotEnv } from "./_env";

carregarDotEnv();

try {
  const env = lerEnv();
  const db = abrirDb(env.DB_PATH);
  const r = await sincronizar(db, criarFontePluggy(env), new Date());
  console.log(`Sincronizado: ${r.contas} contas, ${r.transacoes} transações, ${r.faturas} faturas.`);
} catch (e) {
  console.error(`Falha na sincronização: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}

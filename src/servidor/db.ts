import "server-only";
import { abrirDb, type Db } from "@/db/cliente";
import { prepararDbDemo } from "@/demo/fonte";
import { ehDemo } from "@/demo/modo";
import { lerEnv } from "@/lib/env";

const global = globalThis as unknown as {
  __db?: Db;
  __demo?: { db: Promise<Db>; criadoEm: number };
};

/** Na demo, o que os visitantes mudam (apelidos, simulações) volta ao original depois deste tempo. */
const VIDA_DEMO_MS = 30 * 60_000;

/** Uma conexão por processo (sobrevive ao hot reload em dev). */
export async function pegarDb(): Promise<Db> {
  if (ehDemo()) {
    const d = global.__demo;
    if (!d || Date.now() - d.criadoEm > VIDA_DEMO_MS) {
      const db = abrirDb(":memory:");
      global.__demo = {
        db: prepararDbDemo(db, new Date())
          .then(() => db)
          .catch((e) => {
            global.__demo = undefined; // tenta de novo no próximo acesso
            throw e;
          }),
        criadoEm: Date.now(),
      };
    }
    return global.__demo!.db;
  }
  global.__db ??= abrirDb(lerEnv().DB_PATH);
  return global.__db;
}

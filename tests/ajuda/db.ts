import type { Db } from "@/db/cliente";
import * as s from "@/db/schema";

type NovaTransacao = Partial<typeof s.transacoes.$inferInsert> & {
  id: string;
  origem: string;
  data: string;
  valor: number;
};

export function inserirTransacoes(db: Db, txs: NovaTransacao[]): void {
  for (const t of txs) {
    db.insert(s.transacoes).values({ contaId: t.origem, descricao: "COMPRA", ...t }).run();
  }
}

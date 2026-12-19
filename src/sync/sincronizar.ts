import type { Db } from "@/db/cliente";
import { registrarSync, salvarBancoAtualizado, salvarConsentimento, temTransacoes } from "@/db/repositorio";
import * as s from "@/db/schema";
import { and, eq, gte, notInArray } from "drizzle-orm";
import type { FaturaRow, Transacao } from "@/dominio/tipos";
import { hojeSP, somarDias } from "@/lib/datas";
import type { FontePluggy } from "@/pluggy/fonte";
import { mapearConta, mapearFatura, mapearTransacao } from "@/pluggy/mapear";

const JANELA_PRIMEIRA_SYNC = 365;
const JANELA_SYNC = 45;

export async function sincronizar(
  db: Db,
  fonte: FontePluggy,
  agora: Date,
): Promise<{ contas: number; transacoes: number; faturas: number }> {
  try {
    // Busca tudo antes de gravar: uma falha no meio não deixa o banco pela metade.
    const desde = somarDias(hojeSP(agora), -(temTransacoes(db) ? JANELA_SYNC : JANELA_PRIMEIRA_SYNC));
    const item = await fonte.item();
    const brutas = await fonte.contas();
    const contas = brutas.map((c) => mapearConta(c, agora));
    const transacoes: Transacao[] = [];
    const faturas: FaturaRow[] = [];
    for (const conta of contas) {
      for (const t of await fonte.transacoes(conta.id, desde)) transacoes.push(mapearTransacao(t, conta));
      if (conta.tipo === "CREDIT") faturas.push(...(await fonte.faturas(conta.id)).map(mapearFatura));
    }

    db.transaction((tx) => {
      for (const c of contas) {
        tx.insert(s.contas).values(c).onConflictDoUpdate({ target: s.contas.id, set: c }).run();
      }
      for (const t of transacoes) {
        const linha = {
          id: t.id,
          contaId: t.contaId,
          origem: t.origem,
          data: t.data,
          descricao: t.descricao,
          valor: t.valor,
          categoriaPluggy: t.categoriaPluggy,
          parcelaAtual: t.parcela?.atual ?? null,
          parcelaTotal: t.parcela?.total ?? null,
        };
        tx.insert(s.transacoes).values(linha).onConflictDoUpdate({ target: s.transacoes.id, set: linha }).run();
      }
      // O que sumiu da Pluggy dentro da janela (parcelas antecipadas, compras canceladas) sai daqui também.
      for (const c of contas) {
        const ids = transacoes.filter((t) => t.contaId === c.id).map((t) => t.id);
        if (ids.length === 0) continue; // lista vazia pode ser falha da Pluggy: não apaga nada
        tx.delete(s.transacoes)
          .where(and(eq(s.transacoes.contaId, c.id), gte(s.transacoes.data, desde), notInArray(s.transacoes.id, ids)))
          .run();
      }
      for (const f of faturas) {
        tx.insert(s.faturas).values(f).onConflictDoUpdate({ target: s.faturas.id, set: f }).run();
      }
    });

    if (item.consentExpiraEm) salvarConsentimento(db, item.consentExpiraEm);
    // Um banco pode ter mais de uma conexão: vale a busca mais antiga.
    const porBanco = new Map<string, string>();
    brutas.forEach((b, i) => {
      const em = item.bancoAtualizadoEm[b.itemId];
      const banco = contas[i].instituicao;
      if (em && (!porBanco.has(banco) || em < porBanco.get(banco)!)) porBanco.set(banco, em);
    });
    for (const [banco, em] of porBanco) salvarBancoAtualizado(db, banco, em);
    registrarSync(db, true, null);
    return { contas: contas.length, transacoes: transacoes.length, faturas: faturas.length };
  } catch (e) {
    registrarSync(db, false, e instanceof Error ? e.message : String(e));
    throw e;
  }
}

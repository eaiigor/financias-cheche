import { desc, eq, gte } from "drizzle-orm";
import type { Apelido, Categoria, FaturaRow, Marca, Simulacao, TxRow } from "@/dominio/tipos";
import type { Db } from "./cliente";
import * as s from "./schema";

export type { TxRow, FaturaRow } from "@/dominio/tipos";
export type ContaRow = typeof s.contas.$inferSelect;

// Leitura

export function listarTransacoes(db: Db, desde: string): TxRow[] {
  return db
    .select({
      id: s.transacoes.id,
      origem: s.transacoes.origem,
      data: s.transacoes.data,
      descricao: s.transacoes.descricao,
      valor: s.transacoes.valor,
      categoriaPluggy: s.transacoes.categoriaPluggy,
      parcelaAtual: s.transacoes.parcelaAtual,
      parcelaTotal: s.transacoes.parcelaTotal,
    })
    .from(s.transacoes)
    .where(gte(s.transacoes.data, desde))
    .orderBy(desc(s.transacoes.data), desc(s.transacoes.valor))
    .all();
}

export function temTransacoes(db: Db): boolean {
  return db.select({ id: s.transacoes.id }).from(s.transacoes).limit(1).all().length > 0;
}

export function listarContas(db: Db): ContaRow[] {
  return db.select().from(s.contas).all();
}

export function listarFaturas(db: Db): FaturaRow[] {
  return db.select().from(s.faturas).orderBy(desc(s.faturas.vence)).all();
}

// Apelidos

export function listarApelidos(db: Db): Apelido[] {
  return db
    .select()
    .from(s.apelidos)
    .all()
    .map((a) => ({ chave: a.chave, nome: a.nome, categoria: a.categoria as Categoria }));
}

export function salvarApelido(db: Db, a: Apelido): void {
  db.insert(s.apelidos)
    .values(a)
    .onConflictDoUpdate({ target: s.apelidos.chave, set: { nome: a.nome, categoria: a.categoria } })
    .run();
}

// Marcas

export function listarMarcas(db: Db): Map<string, Marca> {
  return new Map(db.select().from(s.marcas).all().map((m) => [m.transacaoId, m.tipo as Marca]));
}

export function definirMarca(db: Db, txId: string, m: Marca | null): void {
  if (m === null) {
    db.delete(s.marcas).where(eq(s.marcas.transacaoId, txId)).run();
    return;
  }
  db.insert(s.marcas).values({ transacaoId: txId, tipo: m }).onConflictDoUpdate({ target: s.marcas.transacaoId, set: { tipo: m } }).run();
}

// Simulações

export function listarSimulacoes(db: Db): Simulacao[] {
  return db
    .select({ id: s.simulacoes.id, nome: s.simulacoes.nome, total: s.simulacoes.total, parcelas: s.simulacoes.parcelas })
    .from(s.simulacoes)
    .orderBy(s.simulacoes.id)
    .all();
}

export function criarSimulacao(db: Db, sim: Omit<Simulacao, "id">): void {
  db.insert(s.simulacoes).values({ ...sim, criadaEm: new Date().toISOString() }).run();
}

export function removerSimulacao(db: Db, id: number): void {
  db.delete(s.simulacoes).where(eq(s.simulacoes.id, id)).run();
}

// Sync e config

export function ultimaSync(db: Db): { em: string; ok: boolean; mensagem: string | null } | null {
  const l = db.select().from(s.syncLog).orderBy(desc(s.syncLog.id)).limit(1).get();
  return l ? { em: l.em, ok: l.ok, mensagem: l.mensagem } : null;
}

export function ultimaSyncOk(db: Db): string | null {
  return db.select().from(s.syncLog).where(eq(s.syncLog.ok, true)).orderBy(desc(s.syncLog.id)).limit(1).get()?.em ?? null;
}

export function registrarSync(db: Db, ok: boolean, mensagem: string | null): void {
  db.insert(s.syncLog).values({ em: new Date().toISOString(), ok, mensagem }).run();
}

export function lerConsentimento(db: Db): string | null {
  return db.select().from(s.config).where(eq(s.config.chave, "consentExpiraEm")).get()?.valor ?? null;
}

export function salvarConsentimento(db: Db, data: string): void {
  db.insert(s.config)
    .values({ chave: "consentExpiraEm", valor: data })
    .onConflictDoUpdate({ target: s.config.chave, set: { valor: data } })
    .run();
}

const PREFIXO_BANCO = "bancoAtualizadoEm:";

/** Guarda quando a Pluggy buscou os dados no banco (não quando o app sincronizou). */
export function salvarBancoAtualizado(db: Db, banco: string, em: string): void {
  db.insert(s.config)
    .values({ chave: PREFIXO_BANCO + banco, valor: em })
    .onConflictDoUpdate({ target: s.config.chave, set: { valor: em } })
    .run();
}

export function listarBancosAtualizados(db: Db): { banco: string; em: string }[] {
  return db
    .select()
    .from(s.config)
    .all()
    .filter((c) => c.chave.startsWith(PREFIXO_BANCO))
    .map((c) => ({ banco: c.chave.slice(PREFIXO_BANCO.length), em: c.valor }))
    .sort((a, b) => a.banco.localeCompare(b.banco, "pt-BR"));
}

// Antecipações simuladas (só para ver nas faturas; não mexem em nada de verdade)

const CHAVE_ANTECIPACOES = "antecipacoesSimuladas";

export function listarAntecipacoesSim(db: Db): { chave: string; desconto: number | null }[] {
  const v = db.select().from(s.config).where(eq(s.config.chave, CHAVE_ANTECIPACOES)).get()?.valor;
  return v ? JSON.parse(v) : [];
}

function gravarAntecipacoesSim(db: Db, lista: { chave: string; desconto: number | null }[]): void {
  const valor = JSON.stringify(lista);
  db.insert(s.config)
    .values({ chave: CHAVE_ANTECIPACOES, valor })
    .onConflictDoUpdate({ target: s.config.chave, set: { valor } })
    .run();
}

export function salvarAntecipacaoSim(db: Db, a: { chave: string; desconto: number | null }): void {
  const lista = listarAntecipacoesSim(db);
  const i = lista.findIndex((x) => x.chave === a.chave);
  if (i >= 0) lista[i] = a;
  else lista.push(a);
  gravarAntecipacoesSim(db, lista);
}

export function removerAntecipacaoSim(db: Db, chave: string): void {
  gravarAntecipacoesSim(db, listarAntecipacoesSim(db).filter((x) => x.chave !== chave));
}

// Pagamento simulado da fatura aberta (só para ver o saldo; não mexe em nada de verdade)

const CHAVE_PAGAMENTO_FATURA = "pagamentoFaturaSimulado";

export function lerPagamentoFaturaSim(db: Db): { valor: number; mes: string } | null {
  const v = db.select().from(s.config).where(eq(s.config.chave, CHAVE_PAGAMENTO_FATURA)).get()?.valor;
  return v ? JSON.parse(v) : null;
}

export function salvarPagamentoFaturaSim(db: Db, p: { valor: number; mes: string }): void {
  const valor = JSON.stringify(p);
  db.insert(s.config)
    .values({ chave: CHAVE_PAGAMENTO_FATURA, valor })
    .onConflictDoUpdate({ target: s.config.chave, set: { valor } })
    .run();
}

export function removerPagamentoFaturaSim(db: Db): void {
  db.delete(s.config).where(eq(s.config.chave, CHAVE_PAGAMENTO_FATURA)).run();
}

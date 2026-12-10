import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const contas = sqliteTable("contas", {
  id: text("id").primaryKey(),
  instituicao: text("instituicao").notNull(),
  origem: text("origem").notNull(),
  tipo: text("tipo").notNull(),
  subtipo: text("subtipo"),
  nome: text("nome").notNull(),
  saldo: integer("saldo").notNull(),
  limite: integer("limite"),
  limiteDisponivel: integer("limite_disponivel"),
  diaFechamento: integer("dia_fechamento"),
  diaVencimento: integer("dia_vencimento"),
  atualizadoEm: text("atualizado_em").notNull(),
});

export const transacoes = sqliteTable("transacoes", {
  id: text("id").primaryKey(),
  contaId: text("conta_id").notNull(),
  origem: text("origem").notNull(),
  data: text("data").notNull(),
  descricao: text("descricao").notNull(),
  valor: integer("valor").notNull(),
  categoriaPluggy: text("categoria_pluggy"),
  /** Da v1; sem efeito na v2 (as marcas migraram para `marcas`). */
  categoriaManual: text("categoria_manual"),
  parcelaAtual: integer("parcela_atual"),
  parcelaTotal: integer("parcela_total"),
});

export const faturas = sqliteTable("faturas", {
  id: text("id").primaryKey(),
  vence: text("vence").notNull(),
  fecha: text("fecha"),
  total: integer("total").notNull(),
});

export const apelidos = sqliteTable("apelidos", {
  chave: text("chave").primaryKey(),
  nome: text("nome").notNull(),
  categoria: text("categoria").notNull(),
});

export const marcas = sqliteTable("marcas", {
  transacaoId: text("transacao_id").primaryKey(),
  tipo: text("tipo").notNull(),
});

export const simulacoes = sqliteTable("simulacoes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nome: text("nome").notNull(),
  total: integer("total").notNull(),
  parcelas: integer("parcelas").notNull(),
  criadaEm: text("criada_em").notNull(),
});

export const config = sqliteTable("config", {
  chave: text("chave").primaryKey(),
  valor: text("valor").notNull(),
});

export const syncLog = sqliteTable("sync_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  em: text("em").notNull(),
  ok: integer("ok", { mode: "boolean" }).notNull(),
  mensagem: text("mensagem"),
});

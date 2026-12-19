import type { Db } from "@/db/cliente";
import {
  criarSimulacao,
  definirMarca,
  listarApelidos,
  listarFaturas,
  listarTransacoes,
  salvarAntecipacaoSim,
  salvarPagamentoFaturaSim,
  salvarApelido,
  ultimaSyncOk,
} from "@/db/repositorio";
import { comprasParceladas, diasDoCartao, inicioDasProximas, lerValorSimulacao, mesDaFaturaAberta } from "@/dominio/cartao";
import { apelidoDe, CATEGORIAS, CHAVE_MINIMA, categoriaDe, chaveDe, nomeDe } from "@/dominio/regras";
import type { Categoria, Marca } from "@/dominio/tipos";
import type { FontePluggy } from "@/pluggy/fonte";
import { sincronizar } from "@/sync/sincronizar";

export const PARCELAS_VALIDAS = [1, 2, 3, 4, 5, 6, 8, 10, 12];
const UMA_HORA = 3_600_000;

export type ResultadoAtualizar = "recente" | "ok" | "demorou" | "erro";

const emAndamento = new WeakMap<Db, Promise<unknown>>();

/** Sincroniza se a última sync ok passou de 1 h (ou se forçado). Nunca lança. */
export async function fazerAtualizar(
  db: Db,
  criarFonte: () => FontePluggy,
  agora: Date,
  opts: { forcar: boolean; limiteMs?: number },
): Promise<ResultadoAtualizar> {
  const ultima = ultimaSyncOk(db);
  if (!opts.forcar && ultima && agora.getTime() - new Date(ultima).getTime() < UMA_HORA) return "recente";
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Uma sync por vez: quem chega depois espera a que já está rodando.
    let sync = emAndamento.get(db);
    if (!sync) {
      sync = sincronizar(db, criarFonte(), agora).finally(() => emAndamento.delete(db));
      emAndamento.set(db, sync);
    }
    const limite = new Promise<"demorou">((r) => (timer = setTimeout(() => r("demorou"), opts.limiteMs ?? 6000)));
    return await Promise.race([sync.then(() => "ok" as const), limite]);
  } catch {
    return "erro";
  } finally {
    clearTimeout(timer);
  }
}

export function fazerSalvarMovimento(
  db: Db,
  e: { txId: string; nome: string; categoria: Categoria; marca: Marca | null },
): void {
  if (!CATEGORIAS.includes(e.categoria)) throw new Error("Categoria inválida");
  if (e.marca !== null && e.marca !== "nao_gasto" && e.marca !== "atipico") throw new Error("Marca inválida");
  const t = listarTransacoes(db, "0000").find((x) => x.id === e.txId);
  if (!t) throw new Error("Transação não encontrada");
  const apelidos = listarApelidos(db);
  const nome = String(e.nome ?? "").trim().slice(0, 30);
  if (nome || e.categoria !== categoriaDe(t, apelidos)) {
    const chave = apelidoDe(t, apelidos)?.chave ?? chaveDe(t.descricao);
    if (chave.length < CHAVE_MINIMA) throw new Error("Essa movimentação não tem um destinatário para dar nome");
    salvarApelido(db, { chave, nome: nome || nomeDe(t, apelidos), categoria: e.categoria });
  }
  definirMarca(db, t.id, e.marca);
}

export function fazerCriarSimulacao(db: Db, e: { nome: string; valor: string; parcelas: number }): void {
  const total = lerValorSimulacao(String(e.valor ?? ""));
  if (total <= 0) throw new Error("Valor inválido");
  if (!PARCELAS_VALIDAS.includes(e.parcelas)) throw new Error("Parcelas inválidas");
  criarSimulacao(db, { nome: String(e.nome ?? "").trim().slice(0, 30) || "Compra simulada", total, parcelas: e.parcelas });
}

/**
 * Simula antecipar as parcelas que faltam de uma ou mais compras. `valorComDesconto` (opcional) é o
 * que o banco cobraria por todas juntas; o desconto é dividido na proporção de cada compra.
 */
export function fazerSimularAntecipacao(db: Db, e: { chaves: string[]; valorComDesconto: string }, hoje: string): void {
  const chaves = [...new Set(e.chaves ?? [])];
  if (chaves.length === 0) throw new Error("Escolha pelo menos uma compra");
  const inicio = inicioDasProximas(hoje, diasDoCartao(listarFaturas(db)));
  const todas = comprasParceladas(listarTransacoes(db, hoje.slice(0, 7) + "-01"), inicio);
  const compras = chaves.map((k) => todas.find((c) => c.chave === k));
  if (compras.some((c) => !c)) throw new Error("Essa compra não tem parcelas para antecipar");
  const total = compras.reduce((s, c) => s + c!.total, 0);
  const texto = String(e.valorComDesconto ?? "").trim();
  let desconto: number | null = null;
  if (texto) {
    const valor = lerValorSimulacao(texto);
    if (valor <= 0) throw new Error("Valor inválido");
    if (valor > total) throw new Error("O valor com desconto não pode passar do total das parcelas");
    desconto = total - valor;
  }
  let resto = desconto ?? 0;
  compras.forEach((c, i) => {
    let parte: number | null = null;
    if (desconto !== null) {
      parte = i === compras.length - 1 ? resto : Math.round((desconto * c!.total) / total);
      resto -= parte;
    }
    salvarAntecipacaoSim(db, { chave: c!.chave, desconto: parte });
  });
}

/** Simula pagar agora, com o saldo da conta, um valor da fatura aberta. Vale só para ela. */
export function fazerSimularPagamentoFatura(db: Db, e: { valor: string }, hoje: string): void {
  const valor = lerValorSimulacao(String(e.valor ?? ""));
  if (valor <= 0) throw new Error("Valor inválido");
  salvarPagamentoFaturaSim(db, { valor, mes: mesDaFaturaAberta(hoje, diasDoCartao(listarFaturas(db))) });
}

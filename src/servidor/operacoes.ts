import type { Db } from "@/db/cliente";
import { criarSimulacao, definirMarca, listarApelidos, listarTransacoes, salvarApelido, ultimaSyncOk } from "@/db/repositorio";
import { lerValorSimulacao } from "@/dominio/cartao";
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

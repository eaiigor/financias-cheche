import { anoMes, dataNoMes, diaDoMes, mesRef, somarMeses } from "@/lib/datas";
import { mediana } from "./mes";
import type { FaturaRow, Simulacao, TxRow } from "./tipos";

export interface DiasCartao {
  fecha: number;
  vence: number;
}

export interface FaturaCalc {
  mes: string;
  fecha: string;
  vence: string;
  compras: number;
  parcelas: number;
  total: number;
}

export interface ProximaFatura extends FaturaCalc {
  simulado: number;
  simulacoes: { id: number; valor: number }[];
  acimaDoNormal: boolean;
}

/** Dias de fechamento e vencimento da fatura mais recente; sem faturas, 3 e 10. */
export function diasDoCartao(faturas: FaturaRow[]): DiasCartao {
  const f = [...faturas].sort((a, b) => (a.vence < b.vence ? 1 : -1))[0];
  if (!f || !f.fecha) return { fecha: 3, vence: 10 };
  return { fecha: diaDoMes(f.fecha), vence: diaDoMes(f.vence) };
}

const diaNoMes = (mes: string, dia: number) => dataNoMes(...anoMes(mes), dia);

export function mesDaFaturaAberta(hoje: string, dias: DiasCartao): string {
  const mes = mesRef(hoje);
  return diaDoMes(hoje) >= dias.fecha ? somarMeses(mes, 1) : mes;
}

const ehCartao = (t: TxRow) => t.origem === "nubank_cartao" && !/pagamento recebido/i.test(t.descricao);
const ehParcelaAntiga = (t: TxRow) => (t.parcelaTotal ?? 0) > 1 && (t.parcelaAtual ?? 0) > 1;

/** Fatura que vence no mês `mes`: transações do cartão de [fechamento de mes-1, fechamento de mes). */
export function faturaQueVence(txs: TxRow[], mes: string, dias: DiasCartao, hoje: string): FaturaCalc {
  const inicio = diaNoMes(somarMeses(mes, -1), dias.fecha);
  const fecha = diaNoMes(mes, dias.fecha);
  let compras = 0;
  let parcelas = 0;
  for (const t of txs) {
    if (!ehCartao(t) || t.data < inicio || t.data >= fecha) continue;
    if (t.data <= hoje && !ehParcelaAntiga(t)) compras += t.valor;
    else parcelas += t.valor;
  }
  return { mes, fecha, vence: diaNoMes(mes, dias.vence), compras, parcelas, total: compras + parcelas };
}

export function ultimaFatura(
  faturas: FaturaRow[],
  txs: TxRow[],
  hoje: string,
): { vence: string; total: number; paga: boolean } | null {
  const f = [...faturas].sort((a, b) => (a.vence < b.vence ? 1 : -1)).find((x) => x.fecha && x.fecha <= hoje);
  if (!f) return null;
  const pago = txs
    .filter((t) => t.origem === "nubank_conta" && /pagamento de fatura/i.test(t.descricao) && t.data >= f.fecha!)
    .reduce((s, t) => s + t.valor, 0);
  return { vence: f.vence, total: f.total, paga: f.total <= 0 || pago >= f.total * 0.99 };
}

export function parcelaSimulada(s: Simulacao, i: number): number {
  if (i < 0 || i >= s.parcelas) return 0;
  const base = Math.floor(s.total / s.parcelas);
  return i === s.parcelas - 1 ? s.total - base * (s.parcelas - 1) : base;
}

/** "1.234,56" → 123456. Inválido ou ≤ 0 → 0. */
export function lerValorSimulacao(texto: string): number {
  const limpo = texto.replace(/R\$|\s/g, "").replace(/\./g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(limpo)) return 0;
  const v = Math.round(parseFloat(limpo) * 100);
  return v > 0 ? v : 0;
}

export function proximasFaturas(
  txs: TxRow[],
  sims: Simulacao[],
  faturas: FaturaRow[],
  dias: DiasCartao,
  hoje: string,
): { lista: ProximaFatura[]; tipica: number; ultimas: { vence: string; total: number }[] } {
  const ultimas = [...faturas]
    .sort((a, b) => (a.vence < b.vence ? 1 : -1))
    .filter((f) => f.fecha && f.fecha <= hoje && f.total > 10000)
    .slice(0, 3)
    .map((f) => ({ vence: f.vence, total: f.total }));
  const tipica = mediana(ultimas.map((u) => u.total));
  const primeiro = mesDaFaturaAberta(hoje, dias);
  const qtd = Math.max(7, ...sims.map((s) => s.parcelas));
  const lista = Array.from({ length: qtd }, (_, i) => {
    const f = faturaQueVence(txs, somarMeses(primeiro, i), dias, hoje);
    const simulacoes = sims.map((s) => ({ id: s.id, valor: parcelaSimulada(s, i) })).filter((x) => x.valor > 0);
    const simulado = simulacoes.reduce((s, x) => s + x.valor, 0);
    return { ...f, simulado, simulacoes, acimaDoNormal: simulado > 0 && tipica > 0 && f.total + simulado > tipica };
  });
  return { lista, tipica, ultimas };
}

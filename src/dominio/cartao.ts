import { anoMes, dataNoMes, diaDoMes, mesRef, somarMeses } from "@/lib/datas";
import { mediana } from "./mes";
import { chaveDe } from "./regras";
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
  /** Pago antes de a fatura fechar (pagamento adiantado ou parcelas antecipadas). */
  pago: number;
  /** O que ainda falta pagar: compras + parcelas − pago. */
  total: number;
}

export interface ProximaFatura extends FaturaCalc {
  simulado: number;
  simulacoes: { id: number; valor: number }[];
  /** Antecipação simulada: + na aberta (o que entra nela), − nas seguintes (parcelas que saem). */
  antecipacao: number;
  /** Pagamento simulado agora com o saldo da conta (só na aberta). */
  pagoAgora: number;
  acimaDoNormal: boolean;
}

/** Pagamento simulado da fatura aberta; `mes` = mês em que ela vence (vale só para ela). */
export interface PagamentoSim {
  valor: number;
  mes: string;
}

/** Compra parcelada com parcelas que ainda vão cair depois da fatura aberta. */
export interface CompraParcelada {
  chave: string;
  nome: string;
  parcela: number;
  parcelaTotal: number;
  restantes: number;
  total: number;
}

/** Antecipação simulada; desconto em centavos, null = sem desconto. */
export interface AntecipacaoSim {
  chave: string;
  desconto: number | null;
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
  return { mes, fecha, vence: diaNoMes(mes, dias.vence), compras, parcelas, pago: 0, total: compras + parcelas };
}

/**
 * Pagamentos feitos no cartão desde o último fechamento, tirando o que foi para a fatura fechada.
 * É o que o banco já abateu das próximas faturas.
 */
export function pagoAdiantado(txs: TxRow[], faturas: FaturaRow[], hoje: string): number {
  const fechada = [...faturas].sort((a, b) => (a.vence < b.vence ? 1 : -1)).find((x) => x.fecha && x.fecha <= hoje);
  const desde = fechada?.fecha ?? "0000";
  const pagos = txs
    .filter((t) => t.origem === "nubank_cartao" && /pagamento recebido/i.test(t.descricao) && t.data >= desde && t.data <= hoje)
    .reduce((s, t) => s - t.valor, 0);
  return Math.max(0, pagos - Math.max(0, fechada?.total ?? 0));
}

/** Abate o valor adiantado das faturas, da mais próxima para a mais distante. */
export function abaterAdiantado<T extends FaturaCalc>(lista: T[], adiantado: number): T[] {
  let resta = adiantado;
  return lista.map((f) => {
    const pago = Math.min(Math.max(0, f.total), resta);
    resta -= pago;
    return { ...f, pago: f.pago + pago, total: f.total - pago };
  });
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

const chaveCompra = (t: TxRow) => `${chaveDe(t.descricao)}|${t.valor}|${t.parcelaTotal}`;

function parcelasFuturas(txs: TxRow[], aPartirDe: string): Map<string, TxRow[]> {
  const grupos = new Map<string, TxRow[]>();
  for (const t of txs) {
    if (!ehCartao(t) || (t.parcelaTotal ?? 0) < 2 || t.valor <= 0 || t.data < aPartirDe) continue;
    const k = chaveCompra(t);
    grupos.set(k, [...(grupos.get(k) ?? []), t]);
  }
  return grupos;
}

/** Compras que dá para antecipar: as que têm parcelas a partir de `aPartirDe` (o fechamento da aberta). */
export function comprasParceladas(txs: TxRow[], aPartirDe: string): CompraParcelada[] {
  return [...parcelasFuturas(txs, aPartirDe)]
    .map(([chave, g]) => ({
      chave,
      nome: g[0].descricao.replace(/\s+\d+\/\d+$/, "").trim(),
      parcela: g[0].valor,
      parcelaTotal: g[0].parcelaTotal!,
      restantes: g.length,
      total: g.reduce((s, t) => s + t.valor, 0),
    }))
    .sort((a, b) => b.total - a.total);
}

/** Fechamento da fatura aberta: parcelas dessa data em diante caem nas próximas faturas. */
export function inicioDasProximas(hoje: string, dias: DiasCartao): string {
  return diaNoMes(mesDaFaturaAberta(hoje, dias), dias.fecha);
}

const mesesEntre = (de: string, ate: string) => {
  const [a1, m1] = anoMes(de);
  const [a2, m2] = anoMes(ate);
  return (a2 - a1) * 12 + (m2 - m1);
};

export function proximasFaturas(
  txs: TxRow[],
  sims: Simulacao[],
  faturas: FaturaRow[],
  dias: DiasCartao,
  hoje: string,
  antecipacoes: AntecipacaoSim[] = [],
  pagamento: PagamentoSim | null = null,
): { lista: ProximaFatura[]; tipica: number; ultimas: { vence: string; total: number }[] } {
  const ultimas = [...faturas]
    .sort((a, b) => (a.vence < b.vence ? 1 : -1))
    .filter((f) => f.fecha && f.fecha <= hoje && f.total > 10000)
    .slice(0, 3)
    .map((f) => ({ vence: f.vence, total: f.total }));
  const tipica = mediana(ultimas.map((u) => u.total));
  const primeiro = mesDaFaturaAberta(hoje, dias);
  const qtd = Math.max(7, ...sims.map((s) => s.parcelas));
  const calc = Array.from({ length: qtd }, (_, i) => faturaQueVence(txs, somarMeses(primeiro, i), dias, hoje));
  // O que sobra do pagamento adiantado não vai para as seguintes: elas seguem as parcelas que o banco lista.
  const faturasCalc = [...abaterAdiantado(calc.slice(0, 1), pagoAdiantado(txs, faturas, hoje)), ...calc.slice(1)];
  const antecipacao = faturasCalc.map(() => 0);
  if (antecipacoes.length) {
    const grupos = parcelasFuturas(txs, inicioDasProximas(hoje, dias));
    for (const a of antecipacoes) {
      const g = grupos.get(a.chave);
      if (!g) continue;
      const soma = g.reduce((s, t) => s + t.valor, 0);
      for (const t of g) {
        const i = mesesEntre(primeiro, mesDaFaturaAberta(t.data, dias));
        if (i > 0 && i < antecipacao.length) antecipacao[i] -= t.valor;
      }
      antecipacao[0] += Math.max(0, soma - (a.desconto ?? 0));
    }
  }
  const lista = faturasCalc.map((f, i) => {
    const simulacoes = sims.map((s) => ({ id: s.id, valor: parcelaSimulada(s, i) })).filter((x) => x.valor > 0);
    const simulado = simulacoes.reduce((s, x) => s + x.valor, 0);
    const ant = antecipacao[i];
    // O pagamento abate só a aberta e não passa do que ela mostra.
    const pago = i === 0 && pagamento && pagamento.mes === f.mes ? Math.min(pagamento.valor, Math.max(0, f.total + simulado + ant)) : 0;
    const mexeu = simulado > 0 || ant > 0 || pago > 0;
    return {
      ...f,
      simulado,
      simulacoes,
      antecipacao: ant,
      pagoAgora: pago,
      acimaDoNormal: mexeu && tipica > 0 && f.total + simulado + ant - pago > tipica,
    };
  });
  return { lista, tipica, ultimas };
}

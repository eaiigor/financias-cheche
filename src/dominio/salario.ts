import { diaDoMes, mesRef } from "@/lib/datas";
import type { FaturaCalc } from "./cartao";
import type { LinhaConta } from "./contasDoMes";
import type { TxRow } from "./tipos";

export interface SegundaParte {
  valor: number;
  diaMin: number;
  diaMax: number;
  jaCaiu: boolean;
}

export interface Balancete {
  saldo: number;
  salario: number;
  jaCaiu: boolean;
  janela: string;
  contas: { nome: string; valor: number }[];
  /** Fatura que já fechou e ainda não foi paga: o dinheiro dela ainda está no saldo. */
  faturaFechada: { vence: string; total: number } | null;
  fica: number;
  fatura: FaturaCalc;
  depoisDaFatura: number;
}

const ehSalario = (t: TxRow) =>
  t.valor < 0 &&
  (/salary/i.test(t.categoriaPluggy ?? "") || /sal[aá]rio/i.test(t.descricao)) &&
  !/(^|\D)13(\D|$)|d[eé]cimo/i.test(t.descricao);

/** 2ª parte do salário: último depósito entre os dias 15 e 25 (sem o 13º). */
export function segundaParte(txs: TxRow[], hoje: string): SegundaParte | null {
  const segundas = txs
    .filter((t) => ehSalario(t) && diaDoMes(t.data) >= 15 && diaDoMes(t.data) <= 25)
    .sort((a, b) => (a.data < b.data ? 1 : -1));
  if (segundas.length === 0) return null;
  const dias = segundas.slice(0, 4).map((t) => diaDoMes(t.data));
  return {
    valor: -segundas[0].valor,
    diaMin: Math.min(...dias),
    diaMax: Math.max(...dias),
    jaCaiu: segundas.some((t) => t.data.startsWith(mesRef(hoje))),
  };
}

export function balancete(
  saldo: number,
  sp: SegundaParte | null,
  contas: LinhaConta[],
  fatura: FaturaCalc,
  mes: string,
  faturaFechada: { vence: string; total: number } | null = null,
): Balancete | null {
  if (!sp) return null;
  const mm = mes.slice(5, 7);
  const janela = sp.diaMin === sp.diaMax ? `${sp.diaMax}/${mm}` : `${sp.diaMin}–${sp.diaMax}/${mm}`;
  const salario = sp.jaCaiu ? 0 : sp.valor;
  const pendentes = contas
    .filter((l) => l.status !== "pago" && l.valorAnterior > l.valor)
    .map((l) => ({ nome: l.nome, valor: l.valorAnterior - l.valor }));
  const fica = saldo + salario - pendentes.reduce((s, c) => s + c.valor, 0) - (faturaFechada?.total ?? 0);
  return { saldo, salario, jaCaiu: sp.jaCaiu, janela, contas: pendentes, faturaFechada, fica, fatura, depoisDaFatura: fica - fatura.total };
}

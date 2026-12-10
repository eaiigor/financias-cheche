import { diaDoMes, mesRef, somarMeses } from "@/lib/datas";
import { antecipadas, foraDoComum, naoEhGasto } from "./regras";
import type { Apelido, Marca, TxRow } from "./tipos";

export interface Ctx {
  txs: TxRow[];
  apelidos: Apelido[];
  marcas: Map<string, Marca>;
  hoje: string;
}

export const soma = (txs: TxRow[]) => txs.reduce((s, t) => s + Math.abs(t.valor), 0);

export function mediana(ns: number[]): number {
  if (ns.length === 0) return 0;
  const s = [...ns].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

const doMes = (ctx: Ctx, mes: string) => ctx.txs.filter((t) => t.data.startsWith(mes) && t.data <= ctx.hoje);

export function gastosDoMes(ctx: Ctx, mes: string): TxRow[] {
  return doMes(ctx, mes).filter((t) => t.valor > 0 && !naoEhGasto(t, ctx.marcas));
}

export function entradasDoMes(ctx: Ctx, mes: string): TxRow[] {
  return doMes(ctx, mes).filter((t) => t.valor < 0 && t.origem !== "nubank_cartao" && !naoEhGasto(t, ctx.marcas));
}

export interface Ritmo {
  entrou: number;
  saiu: number;
  gastoNormal: number;
  costumaAteHoje: number;
  costumaMes: number;
  diferenca: number;
  status: "normal" | "acima" | "abaixo";
}

export function ritmoDoMes(ctx: Ctx): Ritmo {
  const mes = mesRef(ctx.hoje);
  const dia = diaDoMes(ctx.hoje);
  const ant = antecipadas(ctx.txs);
  const normais = (l: TxRow[]) => l.filter((t) => !foraDoComum(t, ctx.marcas, ant));
  const meses = Array.from({ length: 6 }, (_, i) => somarMeses(mes, -(i + 1))).filter((m) =>
    ctx.txs.some((t) => t.data.startsWith(m)),
  );
  const costumaAteHoje = mediana(meses.map((m) => soma(normais(gastosDoMes(ctx, m)).filter((t) => diaDoMes(t.data) <= dia))));
  const costumaMes = mediana(meses.map((m) => soma(normais(gastosDoMes(ctx, m)))));
  const gastos = gastosDoMes(ctx, mes);
  const gastoNormal = soma(normais(gastos));
  const diferenca = gastoNormal - costumaAteHoje;
  const status = Math.abs(diferenca) < costumaAteHoje * 0.05 ? "normal" : diferenca > 0 ? "acima" : "abaixo";
  return { entrou: soma(entradasDoMes(ctx, mes)), saiu: soma(gastos), gastoNormal, costumaAteHoje, costumaMes, diferenca, status };
}

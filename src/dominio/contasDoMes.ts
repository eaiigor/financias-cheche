import { mesRef, somarMeses } from "@/lib/datas";
import { gastosDoMes, soma, type Ctx } from "./mes";
import { apelidoDe } from "./regras";
import type { Categoria } from "./tipos";

export interface LinhaConta {
  nome: string;
  categoria: Categoria;
  status: "pago" | "parcial" | "pendente";
  valor: number;
  valorAnterior: number;
  n: number;
  nAnterior: number;
  data: string | null;
}

const ORDEM = { pendente: 0, parcial: 1, pago: 2 } as const;

/** Contas que se repetem: cada apelido com pagamento no mês atual ou no anterior. */
export function contasDoMes(ctx: Ctx): { linhas: LinhaConta[]; faltaPagar: number } {
  const mes = mesRef(ctx.hoje);
  const atual = gastosDoMes(ctx, mes);
  const anterior = gastosDoMes(ctx, somarMeses(mes, -1));
  const linhas: LinhaConta[] = [];
  for (const a of ctx.apelidos) {
    const doApelido = (l: typeof atual) => l.filter((t) => apelidoDe(t, ctx.apelidos)?.chave === a.chave);
    const ag = doApelido(atual);
    const pa = doApelido(anterior);
    if (ag.length === 0 && pa.length === 0) continue;
    const status = ag.length === 0 ? "pendente" : ag.length < pa.length ? "parcial" : "pago";
    const data = ag.length ? ag.map((t) => t.data).sort()[0] : null;
    linhas.push({ nome: a.nome, categoria: a.categoria, status, valor: soma(ag), valorAnterior: soma(pa), n: ag.length, nAnterior: pa.length, data });
  }
  linhas.sort((x, y) => ORDEM[x.status] - ORDEM[y.status]);
  const faltaPagar = linhas
    .filter((l) => l.status !== "pago")
    .reduce((s, l) => s + Math.max(0, l.valorAnterior - l.valor), 0);
  return { linhas, faltaPagar };
}

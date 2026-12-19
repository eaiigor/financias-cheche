import type { Db } from "@/db/cliente";
import {
  lerPagamentoFaturaSim,
  listarAntecipacoesSim,
  listarApelidos,
  listarBancosAtualizados,
  listarContas,
  listarFaturas,
  listarMarcas,
  listarSimulacoes,
  listarTransacoes,
  ultimaSyncOk,
} from "@/db/repositorio";
import {
  comprasParceladas,
  diasDoCartao,
  inicioDasProximas,
  type CompraParcelada,
  proximasFaturas,
  ultimaFatura,
  type FaturaCalc,
  type ProximaFatura,
} from "@/dominio/cartao";
import { contasDoMes, type LinhaConta } from "@/dominio/contasDoMes";
import { entradasDoMes, gastosDoMes, ritmoDoMes, soma, type Ctx, type Ritmo } from "@/dominio/mes";
import { antecipadas, apelidoDe, categoriaDe, chaveDe, foraDoComum, naoEhGasto, nomeDe } from "@/dominio/regras";
import { balancete, segundaParte, type Balancete } from "@/dominio/salario";
import type { Apelido, Categoria, Simulacao } from "@/dominio/tipos";
import { hojeSP, mesRef, somarMeses } from "@/lib/datas";

export interface Movimento {
  id: string;
  data: string;
  nome: string;
  descricao: string;
  valor: number;
  categoria: Categoria;
  parcela: string | null;
  naoGasto: boolean;
  foraDoComum: boolean;
  chave: string;
}

export interface GastosMes {
  total: number;
  categorias: { categoria: Categoria; valor: number }[];
  movimentos: Movimento[];
}

export interface Painel {
  hoje: string;
  atualizadoEm: string | null;
  /** Quando a Pluggy buscou os dados em cada banco (o "Atualizar" só copia o que ela já tem). */
  bancos: { banco: string; em: string }[];
  conta: { saldo: number };
  cartao: {
    aberta: FaturaCalc;
    ultima: { vence: string; total: number; paga: boolean } | null;
    limite: number;
    usado: number;
    disponivel: number;
  };
  ritmo: Ritmo;
  contasDoMes: { linhas: LinhaConta[]; faltaPagar: number };
  balancete: Balancete | null;
  meses: { mes: string; entrou: number; saiu: number }[];
  gastos: Record<string, GastosMes>;
  proximas: { lista: ProximaFatura[]; tipica: number; ultimas: { vence: string; total: number }[] };
  simulacoes: Simulacao[];
  /** Compras parceladas que dá para antecipar (parcelas depois da fatura aberta). */
  compras: CompraParcelada[];
  /** Antecipações simuladas: o que entraria na fatura aberta. */
  antecipacoes: { chave: string; nome: string; valor: number; desconto: number | null }[];
  /** Pagamento simulado da fatura aberta (já limitado ao que ela mostra); null sem simulação. */
  pagamentoFatura: number | null;
  /** Saldo da conta depois do pagamento simulado; null sem simulação. */
  saldoDepois: number | null;
  apelidos: Apelido[];
}

export function montarPainel(db: Db, agora: Date): Painel {
  const hoje = hojeSP(agora);
  const mes = mesRef(hoje);
  // Atual + 6 meses para a mediana; inclui as parcelas futuras (data > hoje).
  const txs = listarTransacoes(db, `${somarMeses(mes, -7)}-01`);
  const apelidos = listarApelidos(db);
  const marcas = listarMarcas(db);
  const ctx: Ctx = { txs, apelidos, marcas, hoje };
  const contas = listarContas(db);
  const faturas = listarFaturas(db);
  const sims = listarSimulacoes(db);
  const dias = diasDoCartao(faturas);
  const ant = antecipadas(txs);

  const saldo = contas.filter((c) => c.origem === "nubank_conta").reduce((s, c) => s + c.saldo, 0);
  const cartaoConta = contas.find((c) => c.tipo === "CREDIT");
  const compras = comprasParceladas(txs, inicioDasProximas(hoje, dias));
  const antecipacoesSim = listarAntecipacoesSim(db);
  const antecipacoes = antecipacoesSim.flatMap((a) => {
    const c = compras.find((x) => x.chave === a.chave);
    return c ? [{ chave: a.chave, nome: c.nome, valor: c.total - (a.desconto ?? 0), desconto: a.desconto }] : [];
  });
  const pagamentoSim = lerPagamentoFaturaSim(db);
  const proximas = proximasFaturas(txs, sims, faturas, dias, hoje, antecipacoesSim, pagamentoSim);
  // Vale só para a aberta em que foi simulado; depois que ela fecha, some.
  const pagamentoFatura = pagamentoSim && pagamentoSim.mes === proximas.lista[0].mes ? proximas.lista[0].pagoAgora : null;
  // A primeira das próximas é a aberta, já com o que foi pago adiantado.
  const { simulado: _s, simulacoes: _ss, antecipacao: _an, pagoAgora: _p, acimaDoNormal: _a, ...aberta } = proximas.lista[0];
  const cdm = contasDoMes(ctx);
  const ultima = ultimaFatura(faturas, txs, hoje);
  const fechadaPendente = ultima && !ultima.paga ? { vence: ultima.vence, total: ultima.total } : null;

  const ultimos6 = Array.from({ length: 6 }, (_, i) => somarMeses(mes, -i));
  const gastos: Record<string, GastosMes> = {};
  for (const m of ultimos6) {
    const doMes = txs.filter((t) => t.data.startsWith(m) && t.data <= hoje && t.valor > 0);
    const movimentos: Movimento[] = doMes.map((t) => ({
      id: t.id,
      data: t.data,
      nome: nomeDe(t, apelidos),
      descricao: t.descricao,
      valor: t.valor,
      categoria: categoriaDe(t, apelidos),
      parcela: t.parcelaTotal && t.parcelaTotal > 1 ? `${t.parcelaAtual}/${t.parcelaTotal}` : null,
      naoGasto: naoEhGasto(t, marcas),
      foraDoComum: foraDoComum(t, marcas, ant),
      chave: apelidoDe(t, apelidos)?.chave ?? chaveDe(t.descricao),
    }));
    const porCat = new Map<Categoria, number>();
    for (const mv of movimentos) if (!mv.naoGasto) porCat.set(mv.categoria, (porCat.get(mv.categoria) ?? 0) + mv.valor);
    const categorias = [...porCat].map(([categoria, valor]) => ({ categoria, valor })).sort((a, b) => b.valor - a.valor);
    gastos[m] = { total: categorias.reduce((s, c) => s + c.valor, 0), categorias, movimentos };
  }

  return {
    hoje,
    atualizadoEm: ultimaSyncOk(db),
    bancos: listarBancosAtualizados(db),
    conta: { saldo },
    cartao: {
      aberta,
      ultima,
      limite: cartaoConta?.limite ?? 0,
      usado: cartaoConta?.saldo ?? 0,
      disponivel: cartaoConta?.limiteDisponivel ?? 0,
    },
    ritmo: ritmoDoMes(ctx),
    contasDoMes: cdm,
    balancete: balancete(saldo, segundaParte(txs, hoje), cdm.linhas, aberta, mes, fechadaPendente),
    meses: [...ultimos6].reverse().map((m) => ({ mes: m, entrou: soma(entradasDoMes(ctx, m)), saiu: soma(gastosDoMes(ctx, m)) })),
    gastos,
    proximas,
    simulacoes: sims,
    compras,
    antecipacoes,
    pagamentoFatura,
    saldoDepois: pagamentoFatura === null ? null : saldo - pagamentoFatura,
    apelidos,
  };
}

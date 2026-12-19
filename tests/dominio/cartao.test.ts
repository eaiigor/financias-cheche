import {
  comprasParceladas,
  diasDoCartao,
  faturaQueVence,
  lerValorSimulacao,
  mesDaFaturaAberta,
  parcelaSimulada,
  proximasFaturas,
  ultimaFatura,
} from "@/dominio/cartao";
import type { FaturaRow } from "@/dominio/tipos";
import { tx } from "../ajuda/fabricas";

const dias = { fecha: 3, vence: 10 };

describe("diasDoCartao", () => {
  it("da fatura mais recente, ou 3/10 sem faturas", () => {
    expect(diasDoCartao([])).toEqual({ fecha: 3, vence: 10 });
    expect(diasDoCartao([{ id: "a", vence: "2026-12-12", fecha: "2026-12-05", total: 1 }])).toEqual({ fecha: 5, vence: 12 });
  });
});

describe("mesDaFaturaAberta", () => {
  it("depois do fechamento é o mês seguinte; antes, o corrente", () => {
    expect(mesDaFaturaAberta("2026-12-07", dias)).toBe("2027-01");
    expect(mesDaFaturaAberta("2026-12-03", dias)).toBe("2027-01");
    expect(mesDaFaturaAberta("2026-12-02", dias)).toBe("2026-12");
    expect(mesDaFaturaAberta("2026-12-31", dias)).toBe("2027-01");
    expect(mesDaFaturaAberta("2027-01-02", dias)).toBe("2027-01");
  });
});

describe("faturaQueVence", () => {
  it("separa compras e parcelas na janela de fechamento", () => {
    const txs = [
      tx({ data: "2026-12-05", valor: 26545 }),
      tx({ data: "2026-12-10", valor: 10551, parcelaAtual: 2, parcelaTotal: 10 }),
      tx({ data: "2026-12-06", valor: -50000, descricao: "Pagamento recebido" }),
      tx({ data: "2027-01-03", valor: 9999 }),
      tx({ data: "2026-12-02", valor: 7777 }),
      tx({ data: "2026-12-05", valor: 3000, origem: "nubank_conta" }),
    ];
    expect(faturaQueVence(txs, "2027-01", dias, "2026-12-07")).toEqual({
      mes: "2027-01",
      fecha: "2027-01-03",
      vence: "2027-01-10",
      compras: 26545,
      parcelas: 10551,
      total: 37096,
      pago: 0,
    });
  });
  it("estorno no cartão abate da fatura", () => {
    const txs = [tx({ data: "2026-12-05", valor: 10000 }), tx({ data: "2026-12-06", valor: -2500, descricao: "Estorno" })];
    expect(faturaQueVence(txs, "2027-01", dias, "2026-12-07").total).toBe(7500);
  });
});

describe("ultimaFatura", () => {
  const faturas: FaturaRow[] = [
    { id: "f2", vence: "2027-01-10", fecha: "2027-01-03", total: 0 },
    { id: "f1", vence: "2026-12-10", fecha: "2026-12-03", total: 148790 },
  ];
  it("paga quando houve pagamento de fatura desde o fechamento", () => {
    const pago = tx({ origem: "nubank_conta", data: "2026-12-04", valor: 148790, descricao: "Pagamento de fatura" });
    expect(ultimaFatura(faturas, [pago], "2026-12-07")).toEqual({ vence: "2026-12-10", total: 148790, paga: true });
  });
  it("sem pagamento → não paga", () => {
    expect(ultimaFatura(faturas, [], "2026-12-07")?.paga).toBe(false);
  });
  it("sem faturas → null", () => {
    expect(ultimaFatura([], [], "2026-12-07")).toBeNull();
  });
});

describe("simulação", () => {
  it("parcelaSimulada divide e a última fica com os centavos", () => {
    expect(parcelaSimulada({ id: 1, nome: "x", total: 60000, parcelas: 6 }, 0)).toBe(10000);
    const s = { id: 1, nome: "x", total: 10000, parcelas: 3 };
    expect([0, 1, 2, 3].map((i) => parcelaSimulada(s, i))).toEqual([3333, 3333, 3334, 0]);
  });
  it.each([
    ["1.234,56", 123456],
    ["600", 60000],
    ["R$ 600,00", 60000],
    ["", 0],
    ["0", 0],
    ["abc", 0],
    ["-50", 0],
  ])("lerValorSimulacao(%s) → %i", (texto, esperado) => {
    expect(lerValorSimulacao(texto)).toBe(esperado);
  });
});

describe("proximasFaturas", () => {
  const hoje = "2026-12-07";
  const fechadas: FaturaRow[] = [
    { id: "a", vence: "2026-12-10", fecha: "2026-12-03", total: 100000 },
    { id: "b", vence: "2026-11-10", fecha: "2026-11-03", total: 100000 },
    { id: "c", vence: "2026-10-10", fecha: "2026-10-03", total: 5000 },
    { id: "d", vence: "2026-09-10", fecha: "2026-09-03", total: 100000 },
  ];
  it("7 meses sem simulação, começando na fatura aberta", () => {
    const r = proximasFaturas([], [], fechadas, dias, hoje);
    expect(r.lista).toHaveLength(7);
    expect(r.lista[0].mes).toBe("2027-01");
    expect(r.tipica).toBe(100000);
    expect(r.ultimas.map((u) => u.vence)).toEqual(["2026-12-10", "2026-11-10", "2026-09-10"]);
  });
  it("simulação 12× estende a lista", () => {
    const r = proximasFaturas([], [{ id: 1, nome: "TV", total: 120000, parcelas: 12 }], fechadas, dias, hoje);
    expect(r.lista).toHaveLength(12);
    expect(r.lista[11].simulado).toBe(10000);
  });
  it("marca acima do normal quando a simulação passa da típica", () => {
    const txs = [tx({ data: "2026-12-05", valor: 95000 })];
    const r = proximasFaturas(txs, [{ id: 7, nome: "Shopee", total: 60000, parcelas: 6 }], fechadas, dias, hoje);
    expect(r.lista[0]).toMatchObject({ total: 95000, simulado: 10000, acimaDoNormal: true, simulacoes: [{ id: 7, valor: 10000 }] });
    expect(r.lista[1].acimaDoNormal).toBe(false);
  });

  describe("pagamento adiantado (pagar a fatura antes de fechar ou antecipar parcelas)", () => {
    const compras = [
      tx({ data: "2026-12-04", valor: -100000, descricao: "Pagamento recebido" }), // paga a fatura fechada
      tx({ data: "2026-12-05", valor: 30000 }),
      tx({ data: "2026-12-10", valor: 20000, parcelaAtual: 2, parcelaTotal: 3 }),
      tx({ data: "2027-01-10", valor: 20000, parcelaAtual: 3, parcelaTotal: 3 }),
    ];

    it("abate só a fatura aberta; as seguintes seguem as parcelas que o banco lista", () => {
      const txs = [...compras, tx({ data: "2026-12-19", valor: -60000, descricao: "Pagamento recebido" })];
      const r = proximasFaturas(txs, [], fechadas, dias, "2026-12-19");
      expect(r.lista[0]).toMatchObject({ mes: "2027-01", compras: 30000, parcelas: 20000, pago: 50000, total: 0 });
      expect(r.lista[1]).toMatchObject({ mes: "2027-02", parcelas: 20000, pago: 0, total: 20000 });
    });

    it("o pagamento da fatura fechada não conta como adiantado", () => {
      const r = proximasFaturas(compras, [], fechadas, dias, "2026-12-19");
      expect(r.lista[0]).toMatchObject({ pago: 0, total: 50000 });
    });
  });
});

describe("simular antecipação", () => {
  const hoje = "2026-12-19";
  const fechadas: FaturaRow[] = [{ id: "a", vence: "2026-12-10", fecha: "2026-12-03", total: 0 }];
  const ml = (data: string, n: number) => tx({ data, valor: 14417, descricao: "Mercadolivre*Mercadol", parcelaAtual: n, parcelaTotal: 12 });
  const txs = [
    tx({ data: "2026-12-05", valor: 30000 }),
    ml("2026-12-30", 3), // fatura aberta (janeiro): não é antecipada
    ml("2027-01-30", 4),
    ml("2027-02-28", 5),
    tx({ data: "2027-01-16", valor: 10900, descricao: "Academia 3/6", parcelaAtual: 3, parcelaTotal: 6 }),
  ];
  const chaveMl = "mercadolivre*mercadol|14417|12";

  it("lista as compras com parcelas depois da fatura aberta, maior primeiro", () => {
    expect(comprasParceladas(txs, "2027-01-03")).toEqual([
      { chave: chaveMl, nome: "Mercadolivre*Mercadol", parcela: 14417, parcelaTotal: 12, restantes: 2, total: 28834 },
      { chave: "academia|10900|6", nome: "Academia", parcela: 10900, parcelaTotal: 6, restantes: 1, total: 10900 },
    ]);
  });

  it("tira as parcelas das próximas faturas e soma na aberta", () => {
    const r = proximasFaturas(txs, [], fechadas, dias, hoje, [{ chave: chaveMl, desconto: null }]);
    expect(r.lista[0]).toMatchObject({ mes: "2027-01", total: 44417, antecipacao: 28834 });
    expect(r.lista[1]).toMatchObject({ mes: "2027-02", total: 25317, antecipacao: -14417 });
    expect(r.lista[2]).toMatchObject({ mes: "2027-03", total: 14417, antecipacao: -14417 });
  });

  it("com o desconto informado, a aberta recebe o valor com desconto", () => {
    const r = proximasFaturas(txs, [], fechadas, dias, hoje, [{ chave: chaveMl, desconto: 1000 }]);
    expect(r.lista[0].antecipacao).toBe(27834);
  });

  it("compra que não existe mais é ignorada", () => {
    const r = proximasFaturas(txs, [], fechadas, dias, hoje, [{ chave: "sumiu|1|2", desconto: null }]);
    expect(r.lista.every((f) => f.antecipacao === 0)).toBe(true);
  });
});

describe("simular pagamento da fatura aberta", () => {
  const hoje = "2026-12-19";
  const fechadas: FaturaRow[] = [{ id: "a", vence: "2026-12-10", fecha: "2026-12-03", total: 0 }];
  const ml = (data: string, n: number) => tx({ data, valor: 14417, descricao: "Mercadolivre*Mercadol", parcelaAtual: n, parcelaTotal: 12 });
  const txs = [tx({ data: "2026-12-05", valor: 30000 }), ml("2026-12-30", 3), ml("2027-01-30", 4), ml("2027-02-28", 5)];
  const chaveMl = "mercadolivre*mercadol|14417|12";

  it("abate o valor da aberta e não mexe nas seguintes", () => {
    const sem = proximasFaturas(txs, [], fechadas, dias, hoje);
    const r = proximasFaturas(txs, [], fechadas, dias, hoje, [], { valor: 10000, mes: "2027-01" });
    expect(r.lista[0].pagoAgora).toBe(10000);
    expect(r.lista[0].total).toBe(sem.lista[0].total);
    expect(r.lista.slice(1).every((f) => f.pagoAgora === 0)).toBe(true);
    expect(r.lista.slice(1).map((f) => f.total)).toEqual(sem.lista.slice(1).map((f) => f.total));
  });

  it("paga a aberta inteira, inclusive a antecipação simulada", () => {
    const r = proximasFaturas(txs, [], fechadas, dias, hoje, [{ chave: chaveMl, desconto: null }], { valor: 99999999, mes: "2027-01" });
    const f = r.lista[0];
    expect(f.pagoAgora).toBe(f.total + f.simulado + f.antecipacao);
  });

  it("pagamento de fatura que já fechou é ignorado", () => {
    const r = proximasFaturas(txs, [], fechadas, dias, hoje, [], { valor: 10000, mes: "2026-12" });
    expect(r.lista[0].pagoAgora).toBe(0);
  });
});

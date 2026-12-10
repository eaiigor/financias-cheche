import { entradasDoMes, gastosDoMes, mediana, ritmoDoMes, type Ctx } from "@/dominio/mes";
import type { Marca, TxRow } from "@/dominio/tipos";
import { tx } from "../ajuda/fabricas";

const HOJE = "2026-12-07";
const ctx = (txs: TxRow[], marcas = new Map<string, Marca>()): Ctx => ({ txs, apelidos: [], marcas, hoje: HOJE });

describe("mediana", () => {
  it("vazia → 0, ímpar e par", () => {
    expect(mediana([])).toBe(0);
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([1, 2, 3, 4])).toBe(3);
  });
});

describe("gastos e entradas do mês", () => {
  it("gastos ignoram futuro e 'não é gasto'", () => {
    const ok = tx({ data: "2026-12-05", valor: 500 });
    const futura = tx({ data: "2026-12-30", valor: 900, parcelaAtual: 3, parcelaTotal: 12 });
    const fatura = tx({ data: "2026-12-04", origem: "nubank_conta", descricao: "Pagamento de fatura", valor: 1000 });
    expect(gastosDoMes(ctx([ok, futura, fatura]), "2026-12").map((t) => t.id)).toEqual([ok.id]);
  });
  it("entradas ignoram o cartão", () => {
    const pix = tx({ data: "2026-12-05", origem: "nubank_conta", valor: -3000 });
    const estorno = tx({ data: "2026-12-05", origem: "nubank_cartao", valor: -700 });
    expect(entradasDoMes(ctx([pix, estorno]), "2026-12").map((t) => t.id)).toEqual([pix.id]);
  });
});

describe("ritmoDoMes", () => {
  const anteriores = [
    tx({ data: "2026-11-03", valor: 100 }),
    tx({ data: "2026-10-03", valor: 200 }),
    tx({ data: "2026-09-03", valor: 300 }),
    tx({ data: "2026-11-20", valor: 1000 }),
  ];
  it("dentro de 5% → normal", () => {
    const r = ritmoDoMes(ctx([...anteriores, tx({ data: "2026-12-02", valor: 205 })]));
    expect(r.costumaAteHoje).toBe(200);
    expect(r.status).toBe("normal");
    expect(r.costumaMes).toBe(300);
  });
  it("acima", () => {
    const r = ritmoDoMes(ctx([...anteriores, tx({ data: "2026-12-02", valor: 300 })]));
    expect(r.status).toBe("acima");
    expect(r.diferenca).toBe(100);
  });
  it("fora do comum não entra no gasto comparado", () => {
    const grande = tx({ data: "2026-12-02", valor: 5000 });
    const r = ritmoDoMes(ctx([...anteriores, tx({ data: "2026-12-02", valor: 200 }), grande], new Map([[grande.id, "atipico"]])));
    expect(r.saiu).toBe(5200);
    expect(r.gastoNormal).toBe(200);
    expect(r.status).toBe("normal");
  });
});

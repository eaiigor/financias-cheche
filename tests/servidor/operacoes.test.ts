import { abrirDb } from "@/db/cliente";
import * as s from "@/db/schema";
import { lerPagamentoFaturaSim, listarAntecipacoesSim, removerPagamentoFaturaSim, listarApelidos, listarMarcas, listarSimulacoes, registrarSync, ultimaSync } from "@/db/repositorio";
import type { FontePluggy } from "@/pluggy/fonte";
import { fazerAtualizar, fazerCriarSimulacao, fazerSalvarMovimento, fazerSimularAntecipacao, fazerSimularPagamentoFatura } from "@/servidor/operacoes";
import { inserirTransacoes } from "../ajuda/db";

function fonte(atrasoMs = 0): { fonte: FontePluggy; chamadas: () => number } {
  let n = 0;
  const espera = () => new Promise((r) => setTimeout(r, atrasoMs));
  return {
    chamadas: () => n,
    fonte: {
      item: async () => {
        n++;
        await espera();
        return { status: "UPDATED", consentExpiraEm: null, bancoAtualizadoEm: {} };
      },
      contas: async () => [],
      transacoes: async () => [],
      faturas: async () => [],
    },
  };
}

describe("fazerAtualizar", () => {
  it("não sincroniza se a última sync ok tem menos de 1 h", async () => {
    const db = abrirDb(":memory:");
    registrarSync(db, true, null);
    const f = fonte();
    expect(await fazerAtualizar(db, () => f.fonte, new Date(Date.now() + 30 * 60_000), { forcar: false })).toBe("recente");
    expect(f.chamadas()).toBe(0);
  });
  it("sincroniza se passou de 1 h ou se forçado", async () => {
    const db = abrirDb(":memory:");
    registrarSync(db, true, null);
    const f = fonte();
    expect(await fazerAtualizar(db, () => f.fonte, new Date(Date.now() + 2 * 3_600_000), { forcar: false })).toBe("ok");
    expect(await fazerAtualizar(db, () => f.fonte, new Date(), { forcar: true })).toBe("ok");
    expect(f.chamadas()).toBe(2);
  });
  it("Pluggy lenta: desiste no limite sem lançar", async () => {
    const db = abrirDb(":memory:");
    const f = fonte(400);
    const t0 = Date.now();
    expect(await fazerAtualizar(db, () => f.fonte, new Date(), { forcar: true, limiteMs: 50 })).toBe("demorou");
    expect(Date.now() - t0).toBeLessThan(300);
  });
  it("erro na Pluggy não lança e fica registrado", async () => {
    const db = abrirDb(":memory:");
    const quebrada: FontePluggy = { ...fonte().fonte, item: async () => { throw new Error("fora do ar"); } };
    expect(await fazerAtualizar(db, () => quebrada, new Date(), { forcar: true })).toBe("erro");
    expect(ultimaSync(db)).toMatchObject({ ok: false, mensagem: "fora do ar" });
  });
});

describe("fazerSalvarMovimento", () => {
  const pix = { id: "m1", origem: "nubank_conta", data: "2026-12-06", valor: 9397, descricao: "Transferência enviada pelo Pix|AURORA INSTITUICAO", categoriaPluggy: "Services" };

  it("nome cria apelido para o destinatário; marca vale só para a transação", () => {
    const db = abrirDb(":memory:");
    inserirTransacoes(db, [pix]);
    fazerSalvarMovimento(db, { txId: "m1", nome: "  Shopee  ", categoria: "Casa", marca: "atipico" });
    expect(listarApelidos(db)).toContainEqual({ chave: "aurora instituicao", nome: "Shopee", categoria: "Casa" });
    expect(listarMarcas(db).get("m1")).toBe("atipico");
  });
  it("sem nome e mesma categoria não cria apelido", () => {
    const db = abrirDb(":memory:");
    inserirTransacoes(db, [pix]);
    fazerSalvarMovimento(db, { txId: "m1", nome: "", categoria: "Outros", marca: null });
    expect(listarApelidos(db)).toHaveLength(4);
  });
  it("sem nome e categoria nova cria apelido com o nome original", () => {
    const db = abrirDb(":memory:");
    inserirTransacoes(db, [pix]);
    fazerSalvarMovimento(db, { txId: "m1", nome: "", categoria: "Casa", marca: null });
    expect(listarApelidos(db)).toContainEqual({ chave: "aurora instituicao", nome: "AURORA INSTITUICAO", categoria: "Casa" });
  });
  it("descrição sem destinatário útil não vira apelido", () => {
    const db = abrirDb(":memory:");
    inserirTransacoes(db, [{ ...pix, id: "m3", descricao: "Compra no débito|" }]);
    expect(() => fazerSalvarMovimento(db, { txId: "m3", nome: "Tudo", categoria: "Casa", marca: null })).toThrow();
    expect(listarApelidos(db)).toHaveLength(4);
  });
  it("apelido existente é atualizado pela própria chave", () => {
    const db = abrirDb(":memory:");
    db.insert(s.apelidos).values({ chave: "ricardo mendes", nome: "Aluguel", categoria: "Moradia" }).run();
    inserirTransacoes(db, [{ ...pix, id: "m2", descricao: "Transferência enviada pelo Pix|Ricardo Mendes Souza Rodrigues" }]);
    fazerSalvarMovimento(db, { txId: "m2", nome: "Aluguel apê", categoria: "Moradia", marca: null });
    expect(listarApelidos(db).filter((a) => a.chave.includes("ricardo"))).toEqual([{ chave: "ricardo mendes", nome: "Aluguel apê", categoria: "Moradia" }]);
  });
  it("nome é cortado em 30 caracteres; categoria inválida e transação inexistente rejeitam", () => {
    const db = abrirDb(":memory:");
    inserirTransacoes(db, [pix]);
    fazerSalvarMovimento(db, { txId: "m1", nome: "x".repeat(50), categoria: "Casa", marca: null });
    expect(listarApelidos(db).find((a) => a.chave === "aurora instituicao")?.nome).toHaveLength(30);
    expect(() => fazerSalvarMovimento(db, { txId: "m1", nome: "", categoria: "Nada" as never, marca: null })).toThrow();
    expect(() => fazerSalvarMovimento(db, { txId: "zz", nome: "", categoria: "Casa", marca: null })).toThrow();
  });
});

describe("fazerCriarSimulacao", () => {
  it("cria com valor em texto", () => {
    const db = abrirDb(":memory:");
    fazerCriarSimulacao(db, { nome: "Shopee", valor: "600,00", parcelas: 6 });
    expect(listarSimulacoes(db)).toMatchObject([{ nome: "Shopee", total: 60000, parcelas: 6 }]);
  });
  it("nome vazio vira 'Compra simulada'", () => {
    const db = abrirDb(":memory:");
    fazerCriarSimulacao(db, { nome: " ", valor: "100", parcelas: 1 });
    expect(listarSimulacoes(db)[0].nome).toBe("Compra simulada");
  });
  it.each([
    ["abc", 6],
    ["0", 6],
    ["100", 7],
    ["100", 0],
  ])("rejeita valor %s / parcelas %i", (valor, parcelas) => {
    expect(() => fazerCriarSimulacao(abrirDb(":memory:"), { nome: "x", valor, parcelas })).toThrow();
  });
});

describe("fazerSimularAntecipacao", () => {
  const hoje = "2026-12-19";
  const chave = "loja x|14417|12";
  const outra = "loja y|5000|3";
  function comCompras() {
    const db = abrirDb(":memory:");
    inserirTransacoes(db, [
      { id: "p4", origem: "nubank_cartao", data: "2027-01-30", valor: 14417, descricao: "LOJA X", parcelaAtual: 4, parcelaTotal: 12 },
      { id: "p5", origem: "nubank_cartao", data: "2027-02-28", valor: 14417, descricao: "LOJA X", parcelaAtual: 5, parcelaTotal: 12 },
      { id: "y3", origem: "nubank_cartao", data: "2027-01-20", valor: 5000, descricao: "LOJA Y", parcelaAtual: 3, parcelaTotal: 3 },
    ]);
    return db;
  }
  it("sem valor com desconto, simula sem desconto", () => {
    const db = comCompras();
    fazerSimularAntecipacao(db, { chaves: [chave], valorComDesconto: "" }, hoje);
    expect(listarAntecipacoesSim(db)).toEqual([{ chave, desconto: null }]);
  });
  it("com o valor que o banco cobra, guarda o desconto", () => {
    const db = comCompras();
    fazerSimularAntecipacao(db, { chaves: [chave], valorComDesconto: "280,00" }, hoje);
    expect(listarAntecipacoesSim(db)).toEqual([{ chave, desconto: 834 }]);
  });
  it("várias de uma vez: o desconto é dividido na proporção de cada compra", () => {
    const db = comCompras();
    // total 288,34 + 50,00 = 338,34; cobrado 328,34 → desconto 10,00
    fazerSimularAntecipacao(db, { chaves: [chave, outra], valorComDesconto: "328,34" }, hoje);
    const r = listarAntecipacoesSim(db);
    expect(r.map((a) => a.chave)).toEqual([chave, outra]);
    expect(r[0].desconto! + r[1].desconto!).toBe(1000);
    expect(r[0].desconto).toBe(852);
  });
  it("várias sem desconto", () => {
    const db = comCompras();
    fazerSimularAntecipacao(db, { chaves: [chave, outra], valorComDesconto: "" }, hoje);
    expect(listarAntecipacoesSim(db)).toEqual([{ chave, desconto: null }, { chave: outra, desconto: null }]);
  });
  it("recusa lista vazia, compra sem parcelas futuras e valor maior que o total", () => {
    expect(() => fazerSimularAntecipacao(comCompras(), { chaves: [], valorComDesconto: "" }, hoje)).toThrow();
    expect(() => fazerSimularAntecipacao(comCompras(), { chaves: ["nada|1|2"], valorComDesconto: "" }, hoje)).toThrow();
    expect(() => fazerSimularAntecipacao(comCompras(), { chaves: [chave], valorComDesconto: "300,00" }, hoje)).toThrow();
  });
});

describe("fazerSimularPagamentoFatura", () => {
  it("salva o valor com o mês da fatura aberta", () => {
    const db = abrirDb(":memory:");
    fazerSimularPagamentoFatura(db, { valor: "1.234,56" }, "2026-12-19");
    expect(lerPagamentoFaturaSim(db)).toEqual({ valor: 123456, mes: "2027-01" });
  });

  it("salvar de novo troca o anterior", () => {
    const db = abrirDb(":memory:");
    fazerSimularPagamentoFatura(db, { valor: "100" }, "2026-12-19");
    fazerSimularPagamentoFatura(db, { valor: "200" }, "2026-12-19");
    expect(lerPagamentoFaturaSim(db)).toEqual({ valor: 20000, mes: "2027-01" });
  });

  it("rejeita valor inválido", () => {
    expect(() => fazerSimularPagamentoFatura(abrirDb(":memory:"), { valor: "" }, "2026-12-19")).toThrow("Valor inválido");
    expect(() => fazerSimularPagamentoFatura(abrirDb(":memory:"), { valor: "abc" }, "2026-12-19")).toThrow("Valor inválido");
  });

  it("remove", () => {
    const db = abrirDb(":memory:");
    fazerSimularPagamentoFatura(db, { valor: "100" }, "2026-12-19");
    removerPagamentoFaturaSim(db);
    expect(lerPagamentoFaturaSim(db)).toBeNull();
  });
});

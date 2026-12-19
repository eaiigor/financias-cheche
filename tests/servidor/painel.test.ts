import { abrirDb } from "@/db/cliente";
import { definirMarca, salvarPagamentoFaturaSim } from "@/db/repositorio";
import * as s from "@/db/schema";
import { montarPainel } from "@/servidor/painel";
import { inserirTransacoes } from "../ajuda/db";

const agora = new Date("2026-12-07T15:00:00Z");

test("banco vazio monta um painel com zeros", () => {
  const p = montarPainel(abrirDb(":memory:"), agora);
  expect(p.hoje).toBe("2026-12-07");
  expect(p.conta.saldo).toBe(0);
  expect(p.cartao.ultima).toBeNull();
  expect(p.contasDoMes.linhas).toEqual([]);
  expect(p.bancos).toEqual([]);
  expect(p.compras).toEqual([]);
  expect(p.antecipacoes).toEqual([]);
  expect(p.pagamentoFatura).toBeNull();
  expect(p.saldoDepois).toBeNull();
  expect(p.balancete).toBeNull();
  expect(p.proximas.lista).toHaveLength(7);
  expect(p.meses).toHaveLength(6);
  expect(Object.keys(p.gastos)).toEqual(["2026-12", "2026-11", "2026-10", "2026-09", "2026-08", "2026-07"]);
  expect(JSON.parse(JSON.stringify(p))).toEqual(p);
});

test("painel com dados: saldo, categorias ordenadas e marcas nos movimentos", () => {
  const db = abrirDb(":memory:");
  db.insert(s.contas)
    .values([
      { id: "nc", instituicao: "Nubank", origem: "nubank_conta", tipo: "BANK", nome: "Conta", saldo: 41250, atualizadoEm: agora.toISOString() },
      { id: "cc", instituicao: "Nubank", origem: "nubank_cartao", tipo: "CREDIT", nome: "Cartão", saldo: 512340, limite: 800000, limiteDisponivel: 287660, atualizadoEm: agora.toISOString() },
    ])
    .run();
  db.insert(s.apelidos).values({ chave: "ricardo mendes", nome: "Aluguel", categoria: "Moradia" }).run();
  inserirTransacoes(db, [
    { id: "a", origem: "nubank_conta", data: "2026-12-04", valor: 135000, descricao: "Transferência enviada pelo Pix|Ricardo Mendes Souza", categoriaPluggy: "Transfers" },
    { id: "b", origem: "nubank_cartao", data: "2026-12-05", valor: 3000, descricao: "Point do Pastel", categoriaPluggy: "Eating out" },
    { id: "c", origem: "nubank_conta", data: "2026-12-06", valor: 9397, descricao: "Transferência enviada pelo Pix|AURORA", categoriaPluggy: "Services" },
  ]);
  definirMarca(db, "c", "nao_gasto");
  db.insert(s.faturas).values({ id: "f1", vence: "2026-12-10", fecha: "2026-12-03", total: 148790 }).run();
  inserirTransacoes(db, [
    { id: "sal", origem: "itau", data: "2026-11-19", valor: -158000, descricao: "Salário", categoriaPluggy: "Salary" },
  ]);
  const p = montarPainel(db, agora);
  expect(p.balancete?.faturaFechada).toEqual({ vence: "2026-12-10", total: 148790 });
  expect(p.conta.saldo).toBe(41250);
  expect(p.cartao).toMatchObject({ limite: 800000, usado: 512340, disponivel: 287660 });
  expect(p.gastos["2026-12"].categorias).toEqual([
    { categoria: "Moradia", valor: 135000 },
    { categoria: "Comer fora", valor: 3000 },
  ]);
  const aurora = p.gastos["2026-12"].movimentos.find((m) => m.id === "c")!;
  expect(aurora).toMatchObject({ naoGasto: true, nome: "AURORA", chave: "aurora" });
  expect(p.gastos["2026-12"].movimentos.find((m) => m.id === "a")).toMatchObject({ nome: "Aluguel", chave: "ricardo mendes" });
});

describe("simular pagamento da fatura aberta", () => {
  // agora = 2026-12-07, fechamento dia 3 → aberta vence em 2027-01
  function comFatura() {
    const db = abrirDb(":memory:");
    db.insert(s.contas)
      .values({ id: "nc", instituicao: "Nubank", origem: "nubank_conta", tipo: "BANK", nome: "Conta", saldo: 50000, atualizadoEm: agora.toISOString() })
      .run();
    db.insert(s.faturas).values({ id: "f1", vence: "2026-12-10", fecha: "2026-12-03", total: 0 }).run();
    inserirTransacoes(db, [{ id: "c1", origem: "nubank_cartao", data: "2026-12-05", valor: 30000, descricao: "LOJA" }]);
    return db;
  }

  it("mostra o saldo depois e não muda a aberta da tela Hoje", () => {
    const db = comFatura();
    const sem = montarPainel(db, agora);
    salvarPagamentoFaturaSim(db, { valor: 12000, mes: "2027-01" });
    const p = montarPainel(db, agora);
    expect(p.pagamentoFatura).toBe(12000);
    expect(p.saldoDepois).toBe(50000 - 12000);
    expect(p.cartao.aberta).not.toHaveProperty("pagoAgora");
    expect(p.cartao.aberta.total).toBe(sem.cartao.aberta.total);
  });

  it("pagamento maior que a fatura desconta só o total dela", () => {
    const db = comFatura();
    salvarPagamentoFaturaSim(db, { valor: 99999, mes: "2027-01" });
    const p = montarPainel(db, agora);
    expect(p.pagamentoFatura).toBe(30000);
    expect(p.saldoDepois).toBe(20000);
  });

  it("pagamento de fatura que já fechou não aparece", () => {
    const db = comFatura();
    salvarPagamentoFaturaSim(db, { valor: 12000, mes: "2026-12" });
    const p = montarPainel(db, agora);
    expect(p.pagamentoFatura).toBeNull();
    expect(p.saldoDepois).toBeNull();
  });
});

import type { FaturaCalc } from "@/dominio/cartao";
import type { LinhaConta } from "@/dominio/contasDoMes";
import { balancete, segundaParte } from "@/dominio/salario";
import { tx } from "../ajuda/fabricas";

const sal = (data: string, valor: number, descricao = "Salário Moderna Sistemas Ltda") =>
  tx({ origem: "itau", data, valor: -valor, descricao, categoriaPluggy: "Salary" });

const base = [
  sal("2026-09-18", 158000),
  sal("2026-10-20", 158000),
  sal("2026-11-19", 158000),
  sal("2026-11-06", 240000),
  sal("2026-12-04", 240000),
];

describe("segundaParte", () => {
  it("último depósito entre os dias 15 e 25 e a janela dos últimos 4", () => {
    expect(segundaParte(base, "2026-12-07")).toEqual({ valor: 158000, diaMin: 18, diaMax: 20, jaCaiu: false });
  });
  it("ignora o 13º", () => {
    const r = segundaParte([...base, sal("2026-12-19", 95348, "Salário 13 parcela")], "2026-12-20");
    expect(r?.jaCaiu).toBe(false);
    expect(r?.valor).toBe(158000);
  });
  it("já caiu neste mês", () => {
    expect(segundaParte([...base, sal("2026-12-19", 158000)], "2026-12-20")?.jaCaiu).toBe(true);
  });
  it("sem histórico → null", () => {
    expect(segundaParte([], "2026-12-07")).toBeNull();
  });
});

describe("balancete", () => {
  const fatura: FaturaCalc = { mes: "2027-01", fecha: "2027-01-03", vence: "2027-01-10", compras: 26545, parcelas: 69446, pago: 0, total: 92480 };
  const contas: LinhaConta[] = [
    { nome: "Luz", categoria: "Contas da casa", status: "pendente", valor: 0, valorAnterior: 7245, n: 0, nAnterior: 1, data: null },
    { nome: "Terapia", categoria: "Saúde", status: "parcial", valor: 12000, valorAnterior: 24000, n: 1, nAnterior: 2, data: "2026-12-07" },
    { nome: "Aluguel", categoria: "Moradia", status: "pago", valor: 135000, valorAnterior: 135000, n: 1, nAnterior: 1, data: "2026-12-04" },
  ];
  it("fecha a conta do salário", () => {
    const b = balancete(41250, { valor: 158000, diaMin: 18, diaMax: 20, jaCaiu: false }, contas, fatura, "2026-12");
    expect(b).toMatchObject({
      salario: 158000,
      janela: "18–20/12",
      contas: [{ nome: "Luz", valor: 7245 }, { nome: "Terapia", valor: 12000 }],
      fica: 180005,
      depoisDaFatura: 87525,
    });
  });
  it("salário que já caiu não soma de novo; janela de um dia", () => {
    const b = balancete(41250, { valor: 158000, diaMin: 20, diaMax: 20, jaCaiu: true }, [], fatura, "2026-12");
    expect(b).toMatchObject({ salario: 0, jaCaiu: true, janela: "20/12", fica: 41250 });
  });
  it("fatura já fechada e ainda não paga sai antes do 'fica na conta'", () => {
    const b = balancete(500000, { valor: 158000, diaMin: 18, diaMax: 20, jaCaiu: false }, [], fatura, "2026-12", { vence: "2026-12-10", total: 400000 });
    expect(b).toMatchObject({ faturaFechada: { vence: "2026-12-10", total: 400000 }, fica: 500000 + 158000 - 400000 });
    expect(b!.depoisDaFatura).toBe(b!.fica - 92480);
  });
  it("sem segunda parte → null", () => {
    expect(balancete(41250, null, contas, fatura, "2026-12")).toBeNull();
  });
});

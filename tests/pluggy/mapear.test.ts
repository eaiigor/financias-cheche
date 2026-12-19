import { mapearConta, mapearTransacao } from "@/pluggy/mapear";
import type { PluggyConta } from "@/pluggy/fonte";

const cartaoNubank: PluggyConta = {
  itemId: "item",
  id: "acc-card",
  type: "CREDIT",
  subtype: "CREDIT_CARD",
  name: "Nubank Mastercard",
  marketingName: null,
  balance: 527.17,
  creditData: {
    creditLimit: 5000,
    availableCreditLimit: 3200.5,
    balanceCloseDate: "2026-12-03T00:00:00.000Z",
    balanceDueDate: "2026-12-10T00:00:00.000Z",
  },
};

const agora = new Date("2026-11-15T12:00:00Z");

test("cartão Nubank com dias de fechamento e vencimento", () => {
  expect(mapearConta(cartaoNubank, agora)).toMatchObject({
    id: "acc-card",
    origem: "nubank_cartao",
    tipo: "CREDIT",
    saldo: 52717,
    limite: 500000,
    limiteDisponivel: 320050,
    diaFechamento: 3,
    diaVencimento: 10,
  });
});

test("conta Nubank e conta Itaú", () => {
  expect(mapearConta({ ...cartaoNubank, id: "a", type: "BANK", subtype: "CHECKING_ACCOUNT", name: "Conta Nu", creditData: null }, agora).origem).toBe("nubank_conta");
  expect(mapearConta({ ...cartaoNubank, id: "b", type: "BANK", subtype: "CHECKING_ACCOUNT", name: "Itaú Unibanco", creditData: null }, agora).origem).toBe("itau");
  expect(mapearConta({ ...cartaoNubank, id: "c", type: "BANK", subtype: "CHECKING_ACCOUNT", name: "Conta corrente", marketingName: "ITAU PERSONNALITE", creditData: null }, agora).origem).toBe("itau");
  expect(mapearConta({ ...cartaoNubank, id: "d", type: "BANK", subtype: "CHECKING_ACCOUNT", name: "Outro Banco", creditData: null }, agora).origem).toBe("outra");
});

test("sinal e centavos pelo tipo da transação", () => {
  const conta = mapearConta(cartaoNubank, agora);
  const base = { id: "t", date: "2026-11-10T15:00:00.000Z", description: "IFOOD", category: "Food delivery", creditCardMetadata: null };
  expect(mapearTransacao({ ...base, amount: -45.9, type: "DEBIT" }, conta).valor).toBe(4590);
  expect(mapearTransacao({ ...base, amount: 45.9, type: "DEBIT" }, conta).valor).toBe(4590);
  expect(mapearTransacao({ ...base, amount: 2400.00, type: "CREDIT" }, conta).valor).toBe(-240000);
});

test("parcela e data no fuso de São Paulo", () => {
  const conta = mapearConta(cartaoNubank, agora);
  const t = mapearTransacao(
    {
      id: "t2",
      date: "2026-11-16T01:30:00.000Z",
      description: "MERCADOLIVRE",
      amount: 144.17,
      type: "DEBIT",
      category: null,
      creditCardMetadata: { installmentNumber: 2, totalInstallments: 12 },
    },
    conta,
  );
  expect(t).toMatchObject({ data: "2026-11-15", parcela: { atual: 2, total: 12 }, origem: "nubank_cartao", contaId: "acc-card" });
});
